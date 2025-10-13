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

- Python >= 3.6
- pipenv (https://pipenv.pypa.io/en/latest/)
- A Virtuoso RDF Store with an open sparql endpoint (or an access to the inria VPN to access our demo RDF Store)
- (Optional) If you want to use admin functions (e.g. creating/deleting sessions) : Virtuoso ODBC Driver (The simplest
  way to install it would be to install it as part of installing the latest virtuoso-opensource version on your system)

### Compatibility

The client is developed with Firefox in mind and might have compatibility issues with other browsers.

The client is best compatible with Linux.
Preliminary tests on MacOS show no major issues but minor issues like not being able to zoom in with Ctrl+Mouse Wheel
might arise.

The client is designed with a physical mouse in mind and might suffer issues when using a touchpad.

### 0.- (Optional) Install the right python version

It is recommended to install [pyenv](https://github.com/pyenv/pyenv) to manage your python versions.

Run `pyenv install <version>` to install the right version.

The current recommended version is 3.12

<details>
<summary>To use an older python version (click to expand)</summary>

Theoretically, this project should be compatible with any Python version >= 3.6.
However, pipenv only allows specifying a single python version, not a minimum, thus it has been set to python 3.12,
the latest python version at the time of the creation of this project.

You can force the project to adapt to your python version by editing this line in `Pipfile` `python_version = "3.12"` to
specify your version of python instead.

Using this method requires either :

- Never updating Hyperstorylines to a more recent version
- A good understanding of git, to pull new Hyperstorylines updates without breaking your edited Pipfile

</details>

### 1.- Create the virtual environment

**To install**:

Run `pipenv install` to install the virtual environment with your default python version

If you have several python versions on your machine (e.g. if you followed the previous step to install a specific
version),
run `pipenv install --python <version>` so the virtual environment will be created from that python version

**To enter in the virtual environment**

`pipenv shell`

### 2.- Set up environment variables

Run the command `cp rest_app/default.env rest_app/.env` to create the default `.env` file in the `rest_app` folder.

To use a different endpoint than the default demo, change the `VIRTUOSO_*` variables in `.env` to your own
configuration.  
(If you don't use admin functions, you can ignore the `VIRTUOSO_ODBC_DRIVER` variable)

Set the `ELASTIC_PWD` variable to the password for your ElasticSearch instance (Unused in current version)

### 3.- (Optional) Populate the RDF Store with the necessary data

If you are setting up a new RDF Store : Upload the dataset you want to explore.

In Virtuoso this is made through the conductor (http://localhost:8890/conductor/) > Linked Data > Quad Store Upload.

To use the sample graphs, you can run the command `python manage.py populate_virtuoso`

### 4.- Run the server

`python manage.py runserver`

You'll be able to access Hyperstorylines via http://localhost:8000/

## Additional Virtuoso Requirements

The session implementation queries two default graphs, which can cause Virtuoso Anytime Queries to trigger prematurely.
This can result in missing data, such as missing labels.

If you encounter this issue, your Virtuoso server can benefit from a
SPOG [index scheme](https://docs.openlinksw.com/virtuoso/rdfindexschemesel/).

You can create one by running the following command via isql
```sql
CREATE
BITMAP INDEX RDF_QUAD_SPOG
  ON DB.DBA.RDF_QUAD (S, P, O, G)
  PARTITION (O VARCHAR (-1, 0hexffff));
```