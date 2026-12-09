import random
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from issues.models import Comment, Issue, StatusLog

User = get_user_model()

# Bengaluru wards with approximate centre points.
WARDS = {
    "Koramangala": (12.9352, 77.6245),
    "Indiranagar": (12.9719, 77.6412),
    "Jayanagar": (12.9250, 77.5938),
    "Whitefield": (12.9698, 77.7500),
    "HSR Layout": (12.9116, 77.6474),
    "Malleshwaram": (13.0035, 77.5709),
    "Rajajinagar": (12.9915, 77.5520),
    "BTM Layout": (12.9166, 77.6101),
    "Hebbal": (13.0358, 77.5970),
    "Yelahanka": (13.1007, 77.5963),
    "Electronic City": (12.8452, 77.6602),
    "Marathahalli": (12.9591, 77.6974),
}

TEMPLATES = {
    Issue.Category.LEAKAGE: [
        ("Main pipeline burst near {spot}", "A large pipeline has burst and clean water is flooding the road. It has been running for hours."),
        ("Continuous leakage from valve at {spot}", "The water valve on the footpath is leaking non-stop, wasting thousands of litres every day."),
    ],
    Issue.Category.NO_SUPPLY: [
        ("No water supply for 3 days in {spot}", "Our street has not received municipal water supply for the past three days. Residents are buying tankers."),
        ("Irregular supply schedule at {spot}", "Water comes only for 20 minutes at odd hours, making it impossible to store enough."),
    ],
    Issue.Category.CONTAMINATION: [
        ("Muddy, foul-smelling tap water at {spot}", "Tap water is brown and smells bad. Several children in the area have fallen sick."),
        ("Sewage mixing with drinking water near {spot}", "We suspect a cross-connection — drinking water has a sewage odour since last week."),
    ],
    Issue.Category.LOW_PRESSURE: [
        ("Very low water pressure on {spot}", "Water barely trickles from taps on the first floor. The pressure has been low for two weeks."),
    ],
    Issue.Category.DRAINAGE: [
        ("Sewage overflowing onto road at {spot}", "The manhole is overflowing and dirty water is spreading onto the main road. Unbearable smell."),
        ("Blocked storm drain near {spot}", "The storm water drain is completely blocked with garbage and silt."),
    ],
    Issue.Category.WATERLOGGING: [
        ("Severe waterlogging after rain at {spot}", "Knee-deep water collects after every rain, vehicles are breaking down and pedestrians can't pass."),
    ],
    Issue.Category.ILLEGAL: [
        ("Suspected illegal water connection at {spot}", "A commercial building appears to have tapped directly into the main line without a meter."),
    ],
    Issue.Category.OTHER: [
        ("Damaged public water tap at {spot}", "The public tap is broken and the platform around it has collapsed."),
    ],
}

SPOTS = ["5th Cross", "Main Road", "the bus stop", "the market", "Government School", "the park entrance",
         "1st Main", "the temple junction", "the metro station", "Ring Road signal", "the community hall"]

COMMENTS = [
    "Same problem on our street too!",
    "This has been going on for over a week now.",
    "Thanks for reporting, I've been facing this as well.",
    "Please fix this urgently, elderly residents are struggling.",
    "Saw the BWSSB team here this morning.",
    "Upvoted. Hope it gets resolved soon.",
]


class Command(BaseCommand):
    help = "Seed the database with demo users and realistic water-issue reports."

    def add_arguments(self, parser):
        parser.add_argument("--issues", type=int, default=45)
        parser.add_argument("--reset", action="store_true", help="Delete existing issues first.")

    @transaction.atomic
    def handle(self, *args, **opts):
        random.seed(42)
        if opts["reset"]:
            Issue.objects.all().delete()

        admin = self._user("admin", "admin@aquawatch.local", "admin123", User.Role.ADMIN, "Asha", "Rao", superuser=True)
        officers = [
            self._user("officer", "officer@aquawatch.local", "officer123", User.Role.OFFICER, "Ravi", "Kumar"),
            self._user("officer2", "officer2@aquawatch.local", "officer123", User.Role.OFFICER, "Meena", "Iyer"),
        ]
        citizens = [
            self._user("citizen", "citizen@aquawatch.local", "citizen123", User.Role.CITIZEN, "Arjun", "Sharma"),
        ] + [
            self._user(f"user{i}", f"user{i}@aquawatch.local", "citizen123", User.Role.CITIZEN, fn, ln)
            for i, (fn, ln) in enumerate(
                [("Priya", "Nair"), ("Karthik", "Reddy"), ("Fatima", "Khan"), ("Rahul", "Verma"),
                 ("Divya", "Shetty"), ("Suresh", "Gowda"), ("Ananya", "Das")], start=1)
        ]
        staff = [admin] + officers

        if Issue.objects.exists() and not opts["reset"]:
            self.stdout.write(self.style.WARNING("Issues already exist; skipping issue seeding (use --reset)."))
            return

        now = timezone.now()
        weights = {
            Issue.Status.PENDING: 30, Issue.Status.VERIFIED: 15, Issue.Status.IN_PROGRESS: 20,
            Issue.Status.RESOLVED: 30, Issue.Status.REJECTED: 5,
        }
        flow = [Issue.Status.PENDING, Issue.Status.VERIFIED, Issue.Status.IN_PROGRESS, Issue.Status.RESOLVED]

        for _ in range(opts["issues"]):
            ward, (clat, clng) = random.choice(list(WARDS.items()))
            category = random.choice(list(TEMPLATES.keys()))
            title_t, desc = random.choice(TEMPLATES[category])
            spot = random.choice(SPOTS)
            created = now - timedelta(days=random.randint(0, 28), hours=random.randint(0, 23))
            status = random.choices(list(weights.keys()), weights=list(weights.values()))[0]
            severity = random.choices(
                [s.value for s in Issue.Severity], weights=[20, 40, 28, 12]
            )[0]
            reporter = random.choice(citizens)

            issue = Issue.objects.create(
                title=title_t.format(spot=spot),
                description=desc,
                category=category,
                severity=severity,
                status=Issue.Status.PENDING,
                latitude=clat + random.uniform(-0.012, 0.012),
                longitude=clng + random.uniform(-0.012, 0.012),
                address=f"{spot}, {ward}, Bengaluru",
                ward=ward,
                reporter=reporter,
                created_at=created,
            )
            StatusLog.objects.create(issue=issue, new_status=Issue.Status.PENDING, changed_by=reporter,
                                     note="Issue reported", created_at=created)

            # Walk the issue through its lifecycle so the timeline looks real.
            t = created
            officer = random.choice(staff)
            steps = flow[1:flow.index(status) + 1] if status in flow else [Issue.Status.REJECTED]
            prev = Issue.Status.PENDING
            for step in steps:
                t = min(t + timedelta(hours=random.randint(3, 40)), now)
                note = {
                    Issue.Status.VERIFIED: "Site inspected and complaint verified.",
                    Issue.Status.IN_PROGRESS: "Repair crew dispatched to location.",
                    Issue.Status.RESOLVED: "Work completed and supply restored.",
                    Issue.Status.REJECTED: "Duplicate of an existing complaint.",
                }[step]
                StatusLog.objects.create(issue=issue, old_status=prev, new_status=step,
                                         changed_by=officer, note=note, created_at=t)
                prev = step
            issue.status = status
            if status != Issue.Status.PENDING:
                issue.assigned_to = random.choice(officers)
            if status == Issue.Status.RESOLVED:
                issue.resolved_at = t
            issue.save()

            voters = random.sample(citizens, k=random.randint(0, len(citizens)))
            issue.upvotes.set(voters)
            for _ in range(random.randint(0, 3)):
                Comment.objects.create(
                    issue=issue, author=random.choice(citizens), text=random.choice(COMMENTS),
                    created_at=created + timedelta(hours=random.randint(1, 30)),
                )

        self.stdout.write(self.style.SUCCESS(
            f"Seeded {opts['issues']} issues. Logins: admin/admin123, officer/officer123, citizen/citizen123"
        ))

    def _user(self, username, email, password, role, first, last, superuser=False):
        user, created = User.objects.get_or_create(
            username=username,
            defaults=dict(email=email, role=role, first_name=first, last_name=last,
                          is_staff=superuser, is_superuser=superuser),
        )
        if created:
            user.set_password(password)
            user.save()
        return user
