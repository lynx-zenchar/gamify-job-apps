FROM node:24-alpine AS client
WORKDIR /web
COPY web/package*.json ./
RUN npm ci
COPY web/ .
RUN npm run build

FROM python:3.13-slim
WORKDIR /app
COPY api/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY api/ api/
COPY --from=client /web/dist web/dist
ENV JVQ_DATA=/data
CMD ["python","-m","uvicorn","main:app","--app-dir","api","--host","0.0.0.0","--port","8000"]