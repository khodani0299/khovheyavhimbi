from django.urls import path

from . import views


urlpatterns = [
    path("", views.home, name="home"),
    path("index.html", views.home, name="index"),
    path("about.html", views.about, name="about"),
    path("packages.html", views.packages, name="packages"),
    path("camping.html", views.camping, name="camping"),
    path("hiking.html", views.hiking, name="hiking"),
    path("picnics.html", views.picnics, name="picnics"),
    path("request-quote.html", views.request_quote, name="request-quote"),
]
