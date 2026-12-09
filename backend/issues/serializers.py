from rest_framework import serializers

from accounts.serializers import UserMiniSerializer

from .models import Comment, Issue, StatusLog

MAX_IMAGE_MB = 5


class CommentSerializer(serializers.ModelSerializer):
    author = UserMiniSerializer(read_only=True)

    class Meta:
        model = Comment
        fields = ("id", "author", "text", "created_at")
        read_only_fields = ("id", "author", "created_at")

    def validate_text(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Comment cannot be empty.")
        return value


class StatusLogSerializer(serializers.ModelSerializer):
    changed_by = UserMiniSerializer(read_only=True)
    old_status_display = serializers.CharField(source="get_old_status_display", read_only=True)
    new_status_display = serializers.CharField(source="get_new_status_display", read_only=True)

    class Meta:
        model = StatusLog
        fields = (
            "id", "old_status", "old_status_display", "new_status", "new_status_display",
            "changed_by", "note", "created_at",
        )


class IssueSerializer(serializers.ModelSerializer):
    reporter = UserMiniSerializer(read_only=True)
    assigned_to = UserMiniSerializer(read_only=True)
    category_display = serializers.CharField(source="get_category_display", read_only=True)
    severity_display = serializers.CharField(source="get_severity_display", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    upvote_count = serializers.IntegerField(read_only=True, default=0)
    comment_count = serializers.IntegerField(read_only=True, default=0)
    has_upvoted = serializers.SerializerMethodField()
    can_edit = serializers.SerializerMethodField()

    class Meta:
        model = Issue
        fields = (
            "id", "title", "description",
            "category", "category_display", "severity", "severity_display", "status", "status_display",
            "latitude", "longitude", "address", "ward", "image",
            "reporter", "assigned_to", "upvote_count", "comment_count", "has_upvoted", "can_edit",
            "created_at", "updated_at", "resolved_at",
        )
        read_only_fields = ("id", "status", "reporter", "assigned_to", "created_at", "updated_at", "resolved_at")

    def _user(self):
        request = self.context.get("request")
        return getattr(request, "user", None)

    def get_has_upvoted(self, obj):
        user = self._user()
        if not user or not user.is_authenticated:
            return False
        ids = getattr(obj, "_upvoter_ids", None)
        if ids is not None:
            return user.id in ids
        return obj.upvotes.filter(pk=user.pk).exists()

    def get_can_edit(self, obj):
        user = self._user()
        if not user or not user.is_authenticated:
            return False
        return user.is_staff_member or (obj.reporter_id == user.id and obj.status == Issue.Status.PENDING)

    def validate_title(self, value):
        value = value.strip()
        if len(value) < 5:
            raise serializers.ValidationError("Title should be at least 5 characters.")
        return value

    def validate_description(self, value):
        value = value.strip()
        if len(value) < 10:
            raise serializers.ValidationError("Please describe the issue in at least 10 characters.")
        return value

    def validate_image(self, image):
        if image and image.size > MAX_IMAGE_MB * 1024 * 1024:
            raise serializers.ValidationError(f"Image must be smaller than {MAX_IMAGE_MB} MB.")
        return image


class IssueDetailSerializer(IssueSerializer):
    history = StatusLogSerializer(many=True, read_only=True)

    class Meta(IssueSerializer.Meta):
        fields = IssueSerializer.Meta.fields + ("history",)


class IssueMapSerializer(serializers.ModelSerializer):
    """Lightweight payload for plotting hundreds of markers."""

    category_display = serializers.CharField(source="get_category_display", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    upvote_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Issue
        fields = (
            "id", "title", "category", "category_display", "severity", "status", "status_display",
            "latitude", "longitude", "address", "ward", "upvote_count", "created_at",
        )


class StatusUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Issue.Status.choices)
    note = serializers.CharField(max_length=500, required=False, allow_blank=True)
    assigned_to = serializers.IntegerField(required=False, allow_null=True)
