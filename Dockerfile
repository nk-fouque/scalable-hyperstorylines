# base image
FROM python:3.12
# setup environment variable
ENV DockerHOME=/home/app/webapp

# set work directory
RUN mkdir -p $DockerHOME

# where your code lives
WORKDIR $DockerHOME

# set environment variables
ENV PYTHONDONTWRITEBYTECODE 1
ENV PYTHONUNBUFFERED 1

ENV VIRTUOSO_ENDPOINT scalable-storylines.irisa.fr
ENV VIRTUOSO_HTTP_PORT 8890
ENV VIRTUOSO_ISQL_PORT 1111
ENV VIRTUOSO_ODBC_DRIVER /usr/lib/virtodbc_r.so
ENV VIRTUOSO_USER dba
ENV VIRTUOSO_PWD dba

# install dependencies
RUN apt update
RUN apt install -y unixodbc
RUN pip install --upgrade pip
RUN pip install pipenv

# copy whole project to your docker home directory.
COPY . $DockerHOME

# run this command to install all dependencies
RUN pipenv install --deploy --system

# port where the Django app runs
EXPOSE 8000

# start server
CMD python manage.py runserver 0.0.0.0:8000
