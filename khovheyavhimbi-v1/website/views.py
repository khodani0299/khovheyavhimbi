import logging
import smtplib
from datetime import date

from django.conf import settings
from django.contrib import messages
from django.core.mail import EmailMessage
from django.shortcuts import redirect, render
from django.utils import timezone

from .forms import QuoteRequestForm


logger = logging.getLogger(__name__)


def home(request):
    return render(request, "site/index.html")


def about(request):
    return render(request, "site/about.html")


def packages(request):
    return _quote_page(request, "site/packages.html", anchor="booking")


def camping(request):
    return render(request, "site/camping.html")


def hiking(request):
    return render(request, "site/hiking.html")


def picnics(request):
    return render(request, "site/picnics.html")


def request_quote(request):
    return _quote_page(request, "site/request-quote.html", anchor="quote-request")


def _quote_page(request, template_name, anchor):
    def render_page(form, status=200):
        context = {"quote_form": form, "quote_anchor": anchor}
        return render(request, template_name, context, status=status)

    success_url = f"{request.path}#{anchor}"

    if request.method == "POST":
        form = QuoteRequestForm(request.POST)
        if form.is_valid() and form.is_spam:
            logger.info("Discarded a quote request that filled in the spam trap")
            messages.success(request, "Thanks, your quote request has been sent.")
            return redirect(success_url)
        if form.is_valid():
            data = form.cleaned_data
            body = "\n".join(
                (
                    "New Khovhe Yavhimbi quote request",
                    "",
                    f"Name: {data['name']}",
                    f"Email: {data['email']}",
                    f"Phone: {data['phone']}",
                    f"Service: {data['service']}",
                    f"Package: {data['package']}",
                    f"Additional package: {data['addon'] or 'None'}",
                    f"Preferred date: {data['date'].isoformat()}",
                    f"Number of people: {data['people']}",
                    f"Additional requests: {data['notes'] or 'None'}",
                )
            )
            try:
                EmailMessage(
                    subject="New Khovhe Yavhimbi quote request",
                    body=body,
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    to=[settings.OWNER_EMAIL],
                    reply_to=[data["email"]],
                ).send(fail_silently=False)
            except (OSError, smtplib.SMTPException):
                logger.exception("Could not send a Khovhe Yavhimbi quote request")
                form.add_error(
                    None,
                    "We could not send your request right now. Please try again or contact us by phone.",
                )
                return render_page(form, status=503)

            messages.success(request, "Thanks, your quote request has been sent.")
            return redirect(success_url)

        return render_page(form, status=400)

    initial = {"package": "Not sure yet"}
    for field in ("service", "package", "addon"):
        value = request.GET.get(field)
        if value:
            initial[field] = value
    # The home page booking bar can also pass a date and group size.
    try:
        preferred_date = date.fromisoformat(request.GET.get("date", ""))
    except ValueError:
        preferred_date = None
    if preferred_date and preferred_date >= timezone.localdate():
        initial["date"] = preferred_date
    people = request.GET.get("people", "")
    if people.isdigit() and int(people) >= 1:
        initial["people"] = int(people)
    return render_page(QuoteRequestForm(initial=initial))
