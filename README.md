# HyperStorylines

![](hsl.mp4)

## Associated publication

- [DOI](https://dx.doi.org/10.1177/14738716211045007)
- [PDF @ HAL](https://hal.inria.fr/hal-03352276/document)
- [Sup. material](https://ilda.saclay.inria.fr/hyperstorylines/)

## Demo

A running version of the tool can be found [here](https://hyperstorylines.lisn.upsaclay.fr/).

## Installing  

Below are the instructions to install the tool using Django in a virtual enviroment. Check out our [dockerise branch](https://gitlab.inria.fr/ilda/hyperstorylines/-/tree/dockerise) if you want to install it with Docker.

### Requirements

- Python 3
- pipenv (https://pipenv.pypa.io/en/latest/)
- A Virtuoso RDF Store with an open sparql endpoint (or an access to the inria VPN to access our demo RDF Store)
- (Optional) If you want to use admin functions (e.g. creating/deleting sessions) : Virtuoso ODBC Driver (The simplest
  way to install it would be to install it as part of installing the latest virtuoso-opensource version on your system)

### 1.- Create the virtual environment

**To install**:

`pipenv install`

**To enter in the virtual environment**

`pipenv shell`

### 2.- Set up environment variables

Run the command `cp rest_app/default.env rest_app/.env` to create the default `.env` file in the `rest_app` folder.

To use a different endpoint than the default demo, change the `VIRTUOSO_*` variables in `.env` to your own
configuration.  
(If you don't use admin functions, you can ignore the `VIRTUOSO_ODBC_DRIVER` variable)

Set the `ELASTIC_PWD` variable to the password for your ElasticSearch instance (Unused in current version)

### 3.- Populate the RDF Store with the necessary data

Upload the dataset you want to explore.

In Virtuoso this is made through the conductor (http://localhost:8890/conductor/) > Linked Data > Quad Store Upload.

To use the sample graphs, you can run the command `python manage.py populate_virtuoso`

### 4.- Run the server

`python manage.py runserver`

You'll be able to access Hyperstorylines via http://localhost:8000/
