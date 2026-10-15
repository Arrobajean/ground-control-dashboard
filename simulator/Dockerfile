FROM python:3.12-slim
WORKDIR /app
COPY simulator.py ./
ENV PYTHONUNBUFFERED=1
CMD ["python", "simulator.py", "--url", "http://backend:4000", "--satellites", "SAT-1,SAT-2", "--fault-every", "45"]
