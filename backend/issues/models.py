from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone


class Issue(models.Model):
    class Category(models.TextChoices):
        LEAKAGE = "leakage", "Pipe Leakage"
        NO_SUPPLY = "no_supply", "No Water Supply"
        CONTAMINATION = "contamination", "Contaminated Water"
        LOW_PRESSURE = "low_pressure", "Low Pressure"
        DRAINAGE = "drainage", "Drainage / Sewage Overflow"
        WATERLOGGING = "waterlogging", "Waterlogging"
        ILLEGAL = "illegal_connection", "Illegal Connection"
        OTHER = "other", "Other"

    class Severity(models.TextChoices):
        LOW = "low", "Low"
        MEDIUM = "medium", "Medium"
        HIGH = "high", "High"
        CRITICAL = "critical", "Critical"

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        VERIFIED = "verified", "Verified"
        IN_PROGRESS = "in_progress", "In Progress"
        RESOLVED = "resolved", "Resolved"
        REJECTED = "rejected", "Rejected"

    title = models.CharField(max_length=150)
    description = models.TextField()
    category = models.CharField(max_length=20, choices=Category.choices, default=Category.OTHER)
    severity = models.CharField(max_length=10, choices=Severity.choices, default=Severity.MEDIUM)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.PENDING)

    latitude = models.FloatField(validators=[MinValueValidator(-90), MaxValueValidator(90)])
    longitude = models.FloatField(validators=[MinValueValidator(-180), MaxValueValidator(180)])
    address = models.CharField(max_length=255, blank=True)
    ward = models.CharField(max_length=80, blank=True)
    image = models.ImageField(upload_to="issues/%Y/%m/", blank=True, null=True)

    reporter = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reported_issues"
    )
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assigned_issues",
    )
    upvotes = models.ManyToManyField(settings.AUTH_USER_MODEL, related_name="upvoted_issues", blank=True)

    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["status"]),
            models.Index(fields=["category"]),
            models.Index(fields=["severity"]),
            models.Index(fields=["ward"]),
            models.Index(fields=["created_at"]),
            models.Index(fields=["latitude", "longitude"]),
        ]

    def __str__(self):
        return f"#{self.pk} {self.title} [{self.get_status_display()}]"

    @property
    def is_open(self) -> bool:
        return self.status not in (self.Status.RESOLVED, self.Status.REJECTED)


class Comment(models.Model):
    issue = models.ForeignKey(Issue, on_delete=models.CASCADE, related_name="comments")
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="comments")
    text = models.TextField(max_length=1000)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"Comment by {self.author} on #{self.issue_id}"


class StatusLog(models.Model):
    """Audit trail of every status change on an issue."""

    issue = models.ForeignKey(Issue, on_delete=models.CASCADE, related_name="history")
    old_status = models.CharField(max_length=12, choices=Issue.Status.choices, blank=True)
    new_status = models.CharField(max_length=12, choices=Issue.Status.choices)
    changed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    note = models.CharField(max_length=500, blank=True)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"#{self.issue_id}: {self.old_status or '-'} -> {self.new_status}"
