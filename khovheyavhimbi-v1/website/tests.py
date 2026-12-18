import re
from datetime import timedelta
from unittest.mock import patch

from django.core import mail
from django.test import TestCase, override_settings
from django.utils import timezone


class SitePagesTests(TestCase):
    def test_all_pages_render_one_shared_header_and_footer(self):
        for path in (
            "/",
            "/about.html",
            "/camping.html",
            "/packages.html",
            "/hiking.html",
            "/picnics.html",
            "/request-quote.html",
        ):
            with self.subTest(path=path):
                response = self.client.get(path)
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.content.count(b'class="k-header"'), 1)
                self.assertEqual(response.content.count(b'class="k-footer"'), 1)
                self.assertContains(response, 'href="about.html"')

    def test_about_page_marks_about_navigation_as_current(self):
        response = self.client.get("/about.html")
        self.assertContains(response, 'href="about.html" class="is-active" aria-current="page"')
        self.assertContains(response, "Our story: to be added by the owners")
        self.assertContains(response, "Distance, duration and difficulty: To be confirmed.")

    def test_about_offers_include_each_service_price_and_link(self):
        response = self.client.get("/about.html")
        for value in (
            "Hiking",
            "Hikes from R150",
            'href="hiking.html"',
            "Combos from R750 per night",
            'href="camping.html"',
            "Group R500/person, Couple R900, Family R2,500",
            'href="picnics.html"',
        ):
            with self.subTest(value=value):
                self.assertContains(response, value)

    def test_quote_form_prefills_query_values(self):
        response = self.client.get(
            "/request-quote.html",
            {"service": "Hike", "package": "Not sure yet"},
        )
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'name="service"')
        self.assertContains(response, 'value="Hike" selected')


    def test_camping_page_lists_combos_with_quote_links(self):
        response = self.client.get("/camping.html")
        for value in (
            "Mid Range Tent",
            "R750",
            "VIP Tent",
            "Luxury Combo",
            "Bring Your Own Tent: R400",
            "service=Camping%20stay&amp;package=Combo%203",
            "service=Camping%20stay&amp;package=Combo%205",
            "service=Camping%20stay&amp;package=Luxury%20Combo",
            "service=Camping%20stay&amp;package=Camp%20with%20your%20own%20tent",
        ):
            with self.subTest(value=value):
                self.assertContains(response, value)

    def test_hiking_page_lists_hikes_with_quote_links(self):
        response = self.client.get("/hiking.html")
        for value in (
            "R150",
            "R250",
            "R350",
            "service=Hike&amp;package=Hiking%20to%20Meditation%20Area%20and%20Rock%20Flowing%20Water%20only",
            "service=Hike&amp;package=Hiking%20to%20Meditation%20Area%20and%20Rock%20Flowing%20Water%20only%2C%20with%20coffee%20break",
            "service=Hike&amp;package=Hiking%20to%20Meditation%20Area%2C%20Rock%20Flowing%20Water%20and%20Matalelani%2C%20back%20to%20Camp%20Site%2C%20with%20coffee%20break",
            'id="hiking-options"',
        ):
            with self.subTest(value=value):
                self.assertContains(response, value)

    def test_picnics_page_lists_packages_with_quote_links(self):
        response = self.client.get("/picnics.html")
        for value in (
            "R900",
            "R2,500",
            "R500 <span>per person</span>",
            "service=Picnic&amp;package=Couple%20Picnic",
            "service=Picnic&amp;package=Family%20Picnic",
            "service=Picnic&amp;package=Group%20Picnic",
            'id="couple"',
            'id="family"',
            'id="group"',
            'id="hike"',
            'id="contact"',
        ):
            with self.subTest(value=value):
                self.assertContains(response, value)

    def test_home_booking_bar_prefills_quote_form(self):
        home = self.client.get("/")
        self.assertContains(home, 'id="home-booking" action="request-quote.html" method="get"')
        tomorrow = (timezone.localdate() + timedelta(days=1)).isoformat()
        response = self.client.get(
            "/request-quote.html",
            {"service": "Picnic", "package": "Not sure yet", "date": tomorrow, "people": "4"},
        )
        self.assertContains(response, f'value="{tomorrow}"')
        self.assertContains(response, 'name="people" value="4"')
        ignored = self.client.get(
            "/request-quote.html", {"date": "2000-01-01", "people": "-3"}
        )
        self.assertNotContains(ignored, 'value="2000-01-01"')
        self.assertNotContains(ignored, 'value="-3"')

    def test_every_icon_used_is_defined_on_the_page(self):
        for path in ("/", "/about.html", "/camping.html", "/packages.html", "/hiking.html", "/picnics.html", "/request-quote.html"):
            with self.subTest(path=path):
                html = self.client.get(path).content.decode()
                used = set(re.findall(r'<use href="#([\w-]+)"', html))
                defined = set(re.findall(r'<symbol id="([\w-]+)"', html))
                self.assertFalse(used - defined, f"undefined icons: {used - defined}")

    def test_navigation_lists_packages_once_at_top_level(self):
        html = self.client.get("/").content.decode()
        nav = html.split('id="k-nav"', 1)[1].split("</nav>", 1)[0]
        self.assertEqual(nav.count(">Packages<"), 1)
        self.assertIn('href="packages.html">All packages</a>', nav)

    def test_field_errors_render_beside_their_field(self):
        response = self.client.post(
            "/request-quote.html", {**VALID_QUOTE, "phone": "123"}
        )
        self.assertContains(
            response,
            '<p class="k-field-error" id="f-phone-error">Enter a valid South African phone number.</p>',
            status_code=400,
            html=True,
        )


VALID_QUOTE = {
    "name": "A Customer",
    "email": "customer@example.com",
    "phone": "0762065657",
    "service": "Hike",
    "package": "Not sure yet",
    "addon": "",
    "people": "2",
    "notes": "",
}


@override_settings(
    EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
    OWNER_EMAIL="owner@example.com",
)
class QuoteSafeguardTests(TestCase):
    def setUp(self):
        VALID_QUOTE["date"] = (timezone.localdate() + timedelta(days=1)).isoformat()

    def test_package_must_match_service(self):
        response = self.client.post(
            "/request-quote.html",
            {**VALID_QUOTE, "service": "Picnic", "package": "Combo 3"},
        )
        self.assertContains(response, "This package is for a camping stay", status_code=400)
        self.assertEqual(len(mail.outbox), 0)

    def test_spam_trap_submission_is_not_emailed(self):
        response = self.client.post(
            "/request-quote.html", {**VALID_QUOTE, "website": "http://spam.example"}
        )
        self.assertEqual(response.status_code, 302)
        self.assertEqual(len(mail.outbox), 0)

    def test_packages_page_returns_to_booking_form(self):
        response = self.client.post("/packages.html", VALID_QUOTE)
        self.assertEqual(response["Location"], "/packages.html#booking")
        self.assertEqual(len(mail.outbox), 1)
        page = self.client.get(response["Location"])
        self.assertContains(page, "your quote request has been sent")


class QuoteEmailTests(TestCase):
    @override_settings(
        EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
        OWNER_EMAIL="owner@example.com",
        DEFAULT_FROM_EMAIL="website@example.com",
    )
    def test_valid_quote_request_emails_owner_and_redirects(self):
        response = self.client.post(
            "/request-quote.html",
            {
                "name": "A Customer",
                "email": "customer@example.com",
                "phone": "076 206 5657",
                "service": "Hike",
                "package": "Not sure yet",
                "addon": "",
                "date": (timezone.localdate() + timedelta(days=1)).isoformat(),
                "people": "2",
                "notes": "Morning booking",
            },
        )

        self.assertEqual(response.status_code, 302)
        self.assertEqual(response["Location"], "/request-quote.html#quote-request")
        self.assertEqual(len(mail.outbox), 1)
        sent = mail.outbox[0]
        self.assertEqual(sent.to, ["owner@example.com"])
        self.assertEqual(sent.reply_to, ["customer@example.com"])
        self.assertIn("A Customer", sent.body)
        self.assertIn("Morning booking", sent.body)

    def test_invalid_quote_does_not_send_email_and_keeps_form_data(self):
        response = self.client.post(
            "/request-quote.html",
            {
                "name": "A Customer",
                "email": "customer@example.com",
                "phone": "not a phone",
                "service": "Hike",
                "package": "Not sure yet",
                "addon": "",
                "date": (timezone.localdate() + timedelta(days=1)).isoformat(),
                "people": "2",
                "notes": "",
            },
        )

        self.assertEqual(response.status_code, 400)
        self.assertContains(response, "valid South African phone number", status_code=400)
        self.assertContains(response, "A Customer", status_code=400)
        self.assertEqual(len(mail.outbox), 0)

    @override_settings(
        EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
        OWNER_EMAIL="owner@example.com",
    )
    @patch("website.views.EmailMessage.send", side_effect=OSError("SMTP unavailable"))
    def test_email_failure_is_reported_without_success_redirect(self, send_mock):
        with self.assertLogs("website.views", level="ERROR"):
            response = self.client.post(
                "/request-quote.html",
                {
                    "name": "A Customer",
                    "email": "customer@example.com",
                    "phone": "0762065657",
                    "service": "Hike",
                    "package": "Not sure yet",
                    "addon": "",
                    "date": (timezone.localdate() + timedelta(days=1)).isoformat(),
                    "people": "2",
                    "notes": "",
                },
            )

        self.assertEqual(response.status_code, 503)
        self.assertContains(response, "could not send your request", status_code=503)
        send_mock.assert_called_once()
