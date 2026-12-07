# ./Dockerfile

# FROM debian:11.2-slim
# FROM debian:stable-slim
FROM debian:latest

LABEL Remarks="This is a dockerfile example for Debian system"

### commands below to update the OS
ARG DEBIAN_FRONTEND=noninteractive
ARG DEBCONF_NOWARNINGS=yes
# RUN apt-get update && apt-get upgrade --yes && apt-get install -y apt-utils
# RUN apt-get update && apt-get install -y apt-utils
# RUN apt-get update && apt-get install -y
# RUN apt-get -y update 
# RUN apt-get -y upgrade
# RUN apt-get -y install apt-utils
# RUN apt-get -y install libdb5.3
# RUN apt-get -y install e2fsprogs
# RUN apt -y remove libdb5.3 --allow-remove-essential
# USER jayh
WORKDIR /tmp/hello

ENV GIT_ACCESS_TOKEN="SECRETTOKEN"
ENV SSN="111-22-3333"
ENV SIN="123 456 789"

CMD ["echo", "Hello!"]
