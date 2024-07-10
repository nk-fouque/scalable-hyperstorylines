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
- An RDF Store with a SPARQL 1.1 endpoint. 


### 1.- Create the virtual environment

**To install**:

`pipenv install`

**To enter in the virtual environment**

`pipenv shell`

### 2.- Populate the RDF Store with the necessary data

Upload the dataset you want to explore.

In Virtuoso this is made through the conductor (http://localhost:8890/conductor/) > Linked Data > Quad Store Upload.

### 3. - Specify the endpoint's address

If your SPARQL endpoint's url is different from the default Virtuoso local (http://localhost:8890/sparql/),
you'll have to change the variable `SPARQL_ENDPOINT` in `hyperstorylines/libs/sparql/query_builder.py`.

### 4.- Run the server

`python manage.py runserver`





