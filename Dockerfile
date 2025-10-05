FROM node:22.20.0
WORKDIR /code
COPY package.json /code/
RUN npm install
COPY . /code/