FROM node:24-alpine AS spa
WORKDIR /src
COPY WebApp.API/ClientApp/package.json WebApp.API/ClientApp/package-lock.json ./
RUN npm ci
COPY WebApp.API/ClientApp/ ./
# "true" offers neural networks and the classification of files in the user interface.
ARG VITE_CLASSIFICATION=false
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY WebApp.API/WebApp.API.csproj ./
RUN dotnet restore
COPY WebApp.API/ ./
RUN dotnet publish --no-restore -c Release -o /app -p:SkipSpa=true

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
EXPOSE 8080
COPY --from=build /app ./
COPY --from=spa /src/build ./wwwroot
ENTRYPOINT ["dotnet", "WebApp.API.dll"]
