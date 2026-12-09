from datetime import timedelta

from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Count, Q
from django.db.models.functions import TruncDate
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .filters import IssueFilter
from .geo import bounding_box, haversine_km
from .models import Comment, Issue, StatusLog
from .permissions import IsOwnerOrStaffOrReadOnly, IsStaffMember
from .queries import ward_performance
from .serializers import (
    CommentSerializer,
    IssueDetailSerializer,
    IssueMapSerializer,
    IssueSerializer,
    StatusUpdateSerializer,
)

User = get_user_model()


class IssueViewSet(viewsets.ModelViewSet):
    """
    CRUD for water issues plus:
      GET  /issues/map/            unpaginated marker data (same filters)
      GET  /issues/nearby/         open issues within a radius (duplicate detection)
      POST /issues/{id}/upvote/    toggle upvote
      GET|POST /issues/{id}/comments/
      POST /issues/{id}/status/    staff: change status / assign officer
    """

    filterset_class = IssueFilter
    search_fields = ("title", "description", "address", "ward")
    ordering_fields = ("created_at", "updated_at", "upvote_count", "severity")
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsOwnerOrStaffOrReadOnly]

    def get_queryset(self):
        qs = (
            Issue.objects.select_related("reporter", "assigned_to")
            .annotate(
                upvote_count=Count("upvotes", distinct=True),
                comment_count=Count("comments", distinct=True),
            )
        )
        if self.action == "retrieve":
            qs = qs.prefetch_related("history__changed_by")
        return qs

    def get_serializer_class(self):
        if self.action == "retrieve":
            return IssueDetailSerializer
        if self.action == "map":
            return IssueMapSerializer
        return IssueSerializer

    def _attach_upvoters(self, issues):
        """Avoid an N+1 query for `has_upvoted` on list pages."""
        user = self.request.user
        if not user.is_authenticated:
            return
        ids = {i.id for i in issues}
        voted = set(
            Issue.upvotes.through.objects.filter(issue_id__in=ids, user_id=user.id).values_list("issue_id", flat=True)
        )
        for issue in issues:
            issue._upvoter_ids = {user.id} if issue.id in voted else set()

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(queryset)
        items = page if page is not None else list(queryset)
        self._attach_upvoters(items)
        serializer = self.get_serializer(items, many=True)
        if page is not None:
            return self.get_paginated_response(serializer.data)
        return Response(serializer.data)

    @transaction.atomic
    def perform_create(self, serializer):
        issue = serializer.save(reporter=self.request.user)
        StatusLog.objects.create(
            issue=issue, old_status="", new_status=Issue.Status.PENDING,
            changed_by=self.request.user, note="Issue reported",
        )

    # ------------------------------------------------------------------ extra endpoints
    @action(detail=False, methods=["get"], pagination_class=None)
    def map(self, request):
        qs = self.filter_queryset(self.get_queryset())[:1000]
        return Response(IssueMapSerializer(qs, many=True).data)

    @action(detail=False, methods=["get"])
    def nearby(self, request):
        try:
            lat = float(request.query_params["lat"])
            lng = float(request.query_params["lng"])
        except (KeyError, ValueError):
            return Response({"detail": "lat and lng query params are required."}, status=400)
        radius = min(float(request.query_params.get("radius", 0.5)), 10)

        min_lat, max_lat, min_lng, max_lng = bounding_box(lat, lng, radius)
        candidates = (
            self.get_queryset()
            .filter(latitude__range=(min_lat, max_lat), longitude__range=(min_lng, max_lng))
            .exclude(status__in=[Issue.Status.RESOLVED, Issue.Status.REJECTED])
        )
        results = []
        for issue in candidates:
            d = haversine_km(lat, lng, issue.latitude, issue.longitude)
            if d <= radius:
                data = IssueMapSerializer(issue).data
                data["distance_m"] = round(d * 1000)
                results.append(data)
        results.sort(key=lambda r: r["distance_m"])
        return Response(results[:10])

    @action(detail=True, methods=["post"], permission_classes=[permissions.IsAuthenticated])
    def upvote(self, request, pk=None):
        issue = get_object_or_404(Issue, pk=pk)
        if issue.upvotes.filter(pk=request.user.pk).exists():
            issue.upvotes.remove(request.user)
            upvoted = False
        else:
            issue.upvotes.add(request.user)
            upvoted = True
        return Response({"upvoted": upvoted, "upvote_count": issue.upvotes.count()})

    @action(detail=True, methods=["get", "post"], permission_classes=[permissions.IsAuthenticatedOrReadOnly])
    def comments(self, request, pk=None):
        issue = get_object_or_404(Issue, pk=pk)
        if request.method == "GET":
            qs = issue.comments.select_related("author")
            return Response(CommentSerializer(qs, many=True).data)
        serializer = CommentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(issue=issue, author=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="status", permission_classes=[IsStaffMember])
    @transaction.atomic
    def update_status(self, request, pk=None):
        issue = get_object_or_404(Issue.objects.select_for_update(), pk=pk)
        serializer = StatusUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        if "assigned_to" in data:
            officer_id = data["assigned_to"]
            if officer_id is None:
                issue.assigned_to = None
            else:
                officer = get_object_or_404(User, pk=officer_id)
                if not officer.is_staff_member:
                    return Response({"assigned_to": "Can only assign to municipal staff."}, status=400)
                issue.assigned_to = officer

        old = issue.status
        new = data["status"]
        if old != new:
            issue.status = new
            issue.resolved_at = timezone.now() if new == Issue.Status.RESOLVED else None
            StatusLog.objects.create(
                issue=issue, old_status=old, new_status=new,
                changed_by=request.user, note=data.get("note", ""),
            )
        elif data.get("note"):
            StatusLog.objects.create(
                issue=issue, old_status=old, new_status=new,
                changed_by=request.user, note=data["note"],
            )
        issue.save()
        fresh = self.get_queryset().get(pk=issue.pk)
        return Response(IssueDetailSerializer(fresh, context={"request": request}).data)


class StatsView(APIView):
    """Public transparency dashboard numbers."""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        qs = Issue.objects.all()
        totals = qs.aggregate(
            total=Count("id"),
            pending=Count("id", filter=Q(status=Issue.Status.PENDING)),
            verified=Count("id", filter=Q(status=Issue.Status.VERIFIED)),
            in_progress=Count("id", filter=Q(status=Issue.Status.IN_PROGRESS)),
            resolved=Count("id", filter=Q(status=Issue.Status.RESOLVED)),
            rejected=Count("id", filter=Q(status=Issue.Status.REJECTED)),
            critical_open=Count(
                "id",
                filter=Q(severity=Issue.Severity.CRITICAL)
                & ~Q(status__in=[Issue.Status.RESOLVED, Issue.Status.REJECTED]),
            ),
        )

        by_category = [
            {"key": r["category"], "label": Issue.Category(r["category"]).label, "count": r["count"]}
            for r in qs.values("category").annotate(count=Count("id")).order_by("-count")
        ]
        by_severity = {r["severity"]: r["count"] for r in qs.values("severity").annotate(count=Count("id"))}

        since = timezone.now() - timedelta(days=29)
        daily = {
            r["day"]: r
            for r in qs.filter(created_at__gte=since)
            .annotate(day=TruncDate("created_at"))
            .values("day")
            .annotate(
                reported=Count("id"),
            )
        }
        resolved_daily = {
            r["day"]: r["resolved"]
            for r in qs.filter(resolved_at__gte=since)
            .annotate(day=TruncDate("resolved_at"))
            .values("day")
            .annotate(resolved=Count("id"))
        }
        trend = []
        for i in range(30):
            day = (since + timedelta(days=i)).date()
            trend.append({
                "date": day.isoformat(),
                "reported": daily.get(day, {}).get("reported", 0),
                "resolved": resolved_daily.get(day, 0),
            })

        durations = [
            (r - c).total_seconds() / 3600
            for c, r in qs.filter(resolved_at__isnull=False).values_list("created_at", "resolved_at")
        ]
        avg_resolution_hours = round(sum(durations) / len(durations), 1) if durations else None

        total = totals["total"] or 0
        return Response({
            "totals": totals,
            "resolution_rate": round(100 * totals["resolved"] / total, 1) if total else 0,
            "avg_resolution_hours": avg_resolution_hours,
            "by_category": by_category,
            "by_severity": by_severity,
            "trend": trend,
            "wards": ward_performance(),
            "citizens": User.objects.filter(role=User.Role.CITIZEN).count(),
        })


class MetaView(APIView):
    """Choice lists so the frontend never hard-codes enums out of sync."""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        as_list = lambda choices: [{"value": v, "label": l} for v, l in choices]  # noqa: E731
        return Response({
            "categories": as_list(Issue.Category.choices),
            "severities": as_list(Issue.Severity.choices),
            "statuses": as_list(Issue.Status.choices),
        })
