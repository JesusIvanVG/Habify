# Etapa de compilación (Multi-stage build)
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Copiar el archivo de proyecto y restaurar las dependencias
COPY ["HabifyAPI.csproj", "./"]
RUN dotnet restore "HabifyAPI.csproj"

# Copiar el resto del código y compilar la aplicación
COPY . .
RUN dotnet build "HabifyAPI.csproj" -c Release -o /app/build

# Etapa de publicación
FROM build AS publish
RUN dotnet publish "HabifyAPI.csproj" -c Release -o /app/publish /p:UseAppHost=false

# Etapa final de producción
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
EXPOSE 8080
EXPOSE 8081

# Copiar los archivos publicados desde la etapa anterior
COPY --from=publish /app/publish .

# Variables de entorno por defecto dentro del contenedor
ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production

ENTRYPOINT ["dotnet", "HabifyAPI.dll"]
