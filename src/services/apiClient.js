// src/services/apiClient.js

// URL de nuestra función serverless en Vercel.
const BASE_URL = "/api/weather";

// Función reutilizable para realizar consultas meteorológicas.
async function consultarClima(tipo, lat, lon) {

  try {
    // Construye los parámetros de la consulta.
    const parametros = new URLSearchParams({
      tipo: tipo,
      lat: lat,
      lon: lon
    });

    // Consulta nuestro servidor sin enviar ninguna API Key.
    const res = await fetch(`${BASE_URL}?${parametros}`);

    // Valida que la respuesta sea exitosa.
    if (!res.ok) {
      throw new Error(`Error API meteorológica: ${res.status}`);
    }

    // Convierte la respuesta a JSON.
    const data = await res.json();

    // Retorna los datos meteorológicos obtenidos.
    return data;

  } catch (error) {

    // Registra el error en la consola.
    console.error(`Error al consultar ${tipo}:`, error);

    // Propaga el error al componente que realizó la consulta.
    throw error;
  }
}

// Obtiene el clima actual de una ubicación.
export async function obtenerClimaActual(lat, lon) {
  return consultarClima("weather", lat, lon);
}

// Obtiene el pronóstico de una ubicación.
export async function obtenerPronostico(lat, lon) {
  return consultarClima("forecast", lat, lon);
}