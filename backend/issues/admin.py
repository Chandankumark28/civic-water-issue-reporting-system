from django.contrib import admin

from .models import Comment, Issue, StatusLog


class CommentInline(admin.TabularInline):
    model = Comment
    extra = 0


class StatusLogInline(admin.TabularInline):
    model = StatusLog
    extra = 0
    readonly_fields = ("old_status", "new_status", "changed_by", "note", "created_at")


@admin.register(Issue)
class IssueAdmin(admin.ModelAdmin):
    list_display = ("id", "title", "category", "severity", "status", "ward", "reporter", "assigned_to", "created_at")
    list_filter = ("status", "category", "severity", "ward")
    search_fields = ("title", "description", "address", "ward")
    raw_id_fields = ("reporter", "assigned_to")
    inlines = [StatusLogInline, CommentInline]
    date_hierarchy = "created_at"


admin.site.register(Comment)
admin.site.register(StatusLog)
