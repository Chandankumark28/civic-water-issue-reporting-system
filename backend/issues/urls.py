from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import IssueViewSet, MetaView, StatsView

router = DefaultRouter()
router.register("issues", IssueViewSet, basename="issue")

urlpatterns = [
    path("stats/", StatsView.as_view(), name="stats"),
    path("meta/", MetaView.as_view(), name="meta"),
    path("", include(router.urls)),
]
