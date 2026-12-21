# Généré par setup-heroku-cicd.sh
FROM python:3.12-slim
WORKDIR /app
COPY . .
RUN pip install flask
CMD python3 -m http.server $PORT
