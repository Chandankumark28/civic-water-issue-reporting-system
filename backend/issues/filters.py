import django_filters

from .models import Issue


class IssueFilter(django_filters.FilterSet):
    status = django_filters.MultipleChoiceFilter(choices=Issue.Status.choices)
    category = django_filters.MultipleChoiceFilter(choices=Issue.Category.choices)
    severity = django_filters.MultipleChoiceFilter(choices=Issue.Severity.choices)
    ward = django_filters.CharFilter(lookup_expr="iexact")
    created_after = django_filters.DateFilter(field_name="created_at", lookup_expr="date__gte")
    created_before = django_filters.DateFilter(field_name="created_at", lookup_expr="date__lte")
    mine = django_filters.BooleanFilter(method="filter_mine")
    assigned_to_me = django_filters.BooleanFilter(method="filter_assigned")
    open = django_filters.BooleanFilter(method="filter_open")

    class Meta:
        model = Issue
        fields = ["status", "category", "severity", "ward"]

    def filter_mine(self, qs, name, value):
        user = self.request.user
        if value and user.is_authenticated:
            return qs.filter(reporter=user)
        return qs

    def filter_assigned(self, qs, name, value):
        user = self.request.user
        if value and user.is_authenticated:
            return qs.filter(assigned_to=user)
        return qs

    def filter_open(self, qs, name, value):
        closed = [Issue.Status.RESOLVED, Issue.Status.REJECTED]
        if value is True:
            return qs.exclude(status__in=closed)
        if value is False:
            return qs.filter(status__in=closed)
        return qs
