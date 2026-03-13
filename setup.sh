#!/bin/bash

echo "🚀 Configurando Evently Backend..."

# Navegar al directorio del proyecto
cd "$(dirname "$0")"

# Instalar dependencias
echo "📦 Instalando dependencias..."
npm install

# Verificar si existe la base de datos
echo "📊 Configuración de base de datos..."
echo "Por favor, asegúrate de que MySQL esté corriendo y crea la base de datos:"
echo "  mysql -u root -p -e \"CREATE DATABASE IF NOT EXISTS evently;\""
echo ""
read -p "¿Base de datos lista? (y/n): " -n 1 -r
echo

if [[ ! $REPLY =~ ^[Yy]$ ]]
then
    echo "⚠️  Por favor, crea la base de datos y ejecuta este script nuevamente."
    exit 1
fi

# Ejecutar migraciones
echo "🗄️  Ejecutando migraciones..."
npm run migration:run

# Ejecutar seeders
echo "🌱 Ejecutando seeders..."
npm run seed:run

echo ""
echo "✅ ¡Configuración completa!"
echo ""
echo "Para iniciar el servidor:"
echo "  npm run start:dev"
echo ""
echo "El servidor estará disponible en: http://localhost:3000/api"
