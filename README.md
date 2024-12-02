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
- A Virtuoso RDF Store with an open sparql endpoint


### 1.- Create the virtual environment

**To install**:

`pipenv install`

**To enter in the virtual environment**

`pipenv shell`

### 2.- Set up environment variables

Run the command `cp rest_app/default.env rest_app/.env` to create the default `.env` file in the `rest_app` folder.

To use a different endpoint than Virtuoso's default `http://localhost:8890/`, change the `VIRTUOSO_ENDPOINT` variable in
`.env`.   
Change the `VIRTUOSO_USER` and `VIRTUOSO_PWD` variables in .env to the login info for your Virtuoso account
(even if you use the default admin account 'dba', you should change the default password for safety reasons)

Change the `ELASTIC_PWD` variable to the password for your ElasticSearch instance

### 3.- Populate the RDF Store with the necessary data

Upload the dataset you want to explore.

In Virtuoso this is made through the conductor (http://localhost:8890/conductor/) > Linked Data > Quad Store Upload.

To use the sample graphs, you can run the command `python manage.py populate_virtuoso`

### 4.- Run the server

`python manage.py runserver`





