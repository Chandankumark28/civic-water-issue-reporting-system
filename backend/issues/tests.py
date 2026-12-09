from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APITestCase

from .models import Issue

User = get_user_model()


class IssueAPITests(APITestCase):
    def setUp(self):
        self.citizen = User.objects.create_user("alice", "alice@x.com", "pass12345!")
        self.other = User.objects.create_user("bob", "bob@x.com", "pass12345!")
        self.officer = User.objects.create_user("off", "off@x.com", "pass12345!", role=User.Role.OFFICER)
        self.payload = {
            "title": "Burst pipe on main road",
            "description": "Water gushing out of a broken pipe since morning.",
            "category": "leakage",
            "severity": "high",
            "latitude": 12.97,
            "longitude": 77.59,
            "ward": "Indiranagar",
        }

    def auth(self, user):
        res = self.client.post(reverse("login"), {"username": user.username, "password": "pass12345!"})
        self.assertEqual(res.status_code, 200, res.data)
        self.assertIn("access", res.data)
        self.assertEqual(res.data["user"]["username"], user.username)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")

    def create_issue(self):
        self.auth(self.citizen)
        res = self.client.post("/api/issues/", self.payload, format="json")
        self.assertEqual(res.status_code, 201, res.data)
        return res.data["id"]

    def test_register_returns_tokens(self):
        res = self.client.post(reverse("register"), {
            "username": "newbie", "email": "n@x.com", "password": "Strong#Pass1", "password2": "Strong#Pass1",
        })
        self.assertEqual(res.status_code, 201, res.data)
        self.assertIn("access", res.data)
        self.assertEqual(res.data["user"]["role"], "citizen")

    def test_anonymous_cannot_create(self):
        res = self.client.post("/api/issues/", self.payload, format="json")
        self.assertEqual(res.status_code, 401)

    def test_public_can_list(self):
        self.create_issue()
        self.client.credentials()
        res = self.client.get("/api/issues/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["count"], 1)

    def test_create_logs_history(self):
        issue_id = self.create_issue()
        res = self.client.get(f"/api/issues/{issue_id}/")
        self.assertEqual(res.data["status"], "pending")
        self.assertEqual(len(res.data["history"]), 1)

    def test_citizen_cannot_change_status(self):
        issue_id = self.create_issue()
        res = self.client.post(f"/api/issues/{issue_id}/status/", {"status": "resolved"})
        self.assertEqual(res.status_code, 403)

    def test_officer_changes_status_and_assigns(self):
        issue_id = self.create_issue()
        self.auth(self.officer)
        res = self.client.post(f"/api/issues/{issue_id}/status/",
                               {"status": "resolved", "note": "Fixed", "assigned_to": self.officer.id}, format="json")
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(res.data["status"], "resolved")
        self.assertIsNotNone(res.data["resolved_at"])
        self.assertEqual(res.data["assigned_to"]["id"], self.officer.id)
        self.assertEqual(len(res.data["history"]), 2)

    def test_other_user_cannot_edit(self):
        issue_id = self.create_issue()
        self.auth(self.other)
        res = self.client.patch(f"/api/issues/{issue_id}/", {"title": "Hacked title"}, format="json")
        self.assertEqual(res.status_code, 403)

    def test_upvote_toggle(self):
        issue_id = self.create_issue()
        self.auth(self.other)
        res = self.client.post(f"/api/issues/{issue_id}/upvote/")
        self.assertEqual(res.data, {"upvoted": True, "upvote_count": 1})
        res = self.client.post(f"/api/issues/{issue_id}/upvote/")
        self.assertEqual(res.data, {"upvoted": False, "upvote_count": 0})

    def test_comments(self):
        issue_id = self.create_issue()
        res = self.client.post(f"/api/issues/{issue_id}/comments/", {"text": "Same here"})
        self.assertEqual(res.status_code, 201)
        res = self.client.get(f"/api/issues/{issue_id}/comments/")
        self.assertEqual(len(res.data), 1)

    def test_nearby(self):
        self.create_issue()
        res = self.client.get("/api/issues/nearby/", {"lat": 12.971, "lng": 77.591, "radius": 1})
        self.assertEqual(len(res.data), 1)
        res = self.client.get("/api/issues/nearby/", {"lat": 13.2, "lng": 77.9, "radius": 1})
        self.assertEqual(len(res.data), 0)

    def test_filters_and_stats(self):
        self.create_issue()
        self.assertEqual(self.client.get("/api/issues/", {"category": "leakage"}).data["count"], 1)
        self.assertEqual(self.client.get("/api/issues/", {"category": "drainage"}).data["count"], 0)
        self.assertEqual(self.client.get("/api/issues/", {"mine": "true"}).data["count"], 1)
        stats = self.client.get("/api/stats/").data
        self.assertEqual(stats["totals"]["total"], 1)
        self.assertEqual(stats["wards"][0]["ward"], "Indiranagar")
