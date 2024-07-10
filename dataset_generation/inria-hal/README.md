# Inria-HAL Dataset

These scripts create a dataset based on Papers available on the HAL Platform.  

## Generation
### 1- Run `get_inria_teams.py`
To stay at a reasonable dataset size, only the Rennes and Saclay centers are studied, you can change this in the script by changing the variable `UR_LIST`

### 2- Run `inria_to_rdf.py`
Run with -h for parameters.  
This creates a dataset (by default inria_hal.ttl) that can be enough to study

### 3- Run `inria_rdf_expand.py`
Install additional dependencies from `add_requirements.txt` or comment lines referring to `handle_abstracts`.

Run with -h for parameters.  
This creates an additional file (by default inria_hal_expand.ttl) that must be added to a graph where inria_hal.ttl has already been uploaded.

### 4- Run `inria_rdf_expand_geo.py`
Run with -h for parameters.  
This script will at some point hit the request limit of the geonames API, at which point it will save its state and can be run once again at least 1 hour later.  
The script will also print warnings about places it has not found in the geonames API, if you believe that is an error of the dataset, you can add a line in `FIX_CITIES`.

This creates an additional file (by default inria_hal_expand_geo.ttl) that must be added to a graph where inria_hal.ttl has already been uploaded.