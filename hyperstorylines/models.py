from django.db import models
from django.conf import settings


class City(models.Model):
    # Do we need the codes or with the names is enough?
    name = models.CharField(max_length=200)
    region = models.CharField(max_length=200)
    country = models.CharField(max_length=200)


class InriaPeople(models.Model):
    name = models.CharField(max_length=200)
    team = models.CharField(max_length=200)
    center = models.CharField(max_length=200)
    category = models.CharField(max_length=200)
    theme = models.CharField(max_length=200)
    domain = models.CharField(max_length=200)

