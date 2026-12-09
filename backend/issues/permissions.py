from rest_framework import permissions


class IsStaffMember(permissions.BasePermission):
    """Field officers, admins and superusers."""

    message = "Only municipal staff can perform this action."

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.is_staff_member)


class IsOwnerOrStaffOrReadOnly(permissions.BasePermission):
    """
    Anyone can read. Reporters may edit/delete their own issue while it is still pending.
    Staff can edit/delete any issue.
    """

    message = "You can only modify your own reports while they are pending."

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        user = request.user
        if not user.is_authenticated:
            return False
        if user.is_staff_member:
            return True
        return obj.reporter_id == user.id and obj.status == obj.Status.PENDING
