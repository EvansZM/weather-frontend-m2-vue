// Importa el listado de ciudades autorizadas.
import { lugares } from "../src/data/lugares.js";

// URL base de OpenWeatherMap.
const BASE_URL = "https://api.openweathermap.org/data/2.5";

// Endpoints permitidos para evitar consultas arbitrarias.
const ENDPOINTS = ["weather", "forecast"];

// Función ejecutada en el servidor de Vercel.
export default {
    async fetch(request) {

        // Permite únicamente peticiones GET.
        if (request.method !== "GET") {
            return Response.json(
                { error: "Método no permitido" },
                { status: 405, headers: { Allow: "GET" } }
            );
        }

        // Obtiene la clave privada desde el entorno del servidor.
        const API_KEY = process.env.OPENWEATHER_API_KEY;

        // Comprueba que exista la clave.
        if (!API_KEY) {
            return Response.json(
                { error: "Servicio no configurado" },
                { status: 500 }
            );
        }

        // Obtiene los parámetros enviados desde Vue.
        const { searchParams } = new URL(request.url);

        const tipo = searchParams.get("tipo");
        const lat = searchParams.get("lat");
        const lon = searchParams.get("lon");

        // Valida el tipo de consulta.
        if (!ENDPOINTS.includes(tipo)) {
            return Response.json(
                { error: "Tipo de consulta inválido" },
                { status: 400 }
            );
        }

        // Comprueba que se hayan recibido ambas coordenadas.
        if (!lat?.trim() || !lon?.trim()) {
            return Response.json(
                { error: "Faltan coordenadas" },
                { status: 400 }
            );
        }

        // Convierte las coordenadas a valores numéricos.
        const latitud = Number(lat);
        const longitud = Number(lon);

        // Valida los rangos geográficos permitidos.
        if (
            !Number.isFinite(latitud) ||
            !Number.isFinite(longitud) ||
            latitud < -90 ||
            latitud > 90 ||
            longitud < -180 ||
            longitud > 180
        ) {
            return Response.json(
                { error: "Coordenadas inválidas" },
                { status: 400 }
            );
        }

        // Comprueba que las coordenadas pertenezcan a una ciudad autorizada.
        const ciudadPermitida = lugares.some(
            lugar => lugar.lat === latitud && lugar.lon === longitud
        );

        // Rechaza la consulta si la ciudad no pertenece al listado.
        if (!ciudadPermitida) {
            return Response.json(
                { error: "Ciudad no autorizada" },
                { status: 400 }
            );
        }

        try {
            // Construye la URL de OpenWeatherMap.
            const url = new URL(`${BASE_URL}/${tipo}`);

            // Agrega los parámetros de consulta.
            url.searchParams.set("lat", latitud);
            url.searchParams.set("lon", longitud);
            url.searchParams.set("appid", API_KEY);
            url.searchParams.set("units", "metric");
            url.searchParams.set("lang", "es");

            // Realiza la consulta con un máximo de espera de 10 segundos.
            const respuesta = await fetch(url, {
                signal: AbortSignal.timeout(10000)
            });

            // Controla los errores del proveedor meteorológico.
            if (!respuesta.ok) {
                return Response.json(
                    { error: "Error al consultar OpenWeatherMap" },
                    { status: respuesta.status === 429 ? 429 : 502 }
                );
            }

            // Convierte la respuesta a JSON.
            const datos = await respuesta.json();

            // Define la duración de la caché en segundos.
            // Clima actual: 5 minutos.
            // Pronóstico: 15 minutos.
            const tiempoCache = tipo === "weather" ? 300 : 900;

            // Devuelve los datos meteorológicos y configura la caché.
            return Response.json(datos, {
                headers: {
                    // El navegador debe comprobar la vigencia de los datos.
                    "Cache-Control": "public, max-age=0",

                    // Permite que la CDN de Vercel reutilice la respuesta.
                    "Vercel-CDN-Cache-Control": `public, s-maxage=${tiempoCache}`
                }
            });

        } catch (error) {
            // Registra solamente el tipo de error, sin exponer la clave.
            console.error("Error meteorológico:", error.name);

            // Devuelve una respuesta de error controlada.
            return Response.json(
                { error: "Servicio meteorológico no disponible" },
                { status: 502 }
            );
        }
    }
};