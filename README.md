# BioSOS — Sitio web comercial

Landing page para presentar y vender la plataforma **BioSOS — Sistema Integral de Emergencias** a empresas de ambulancias en Colombia y la zona de frontera colombo-venezolana.

Es un sitio estático (HTML + CSS + JavaScript, sin dependencias ni build).

## Estructura

```
index.html        Página completa
css/styles.css    Estilos (paleta y tipografías de la marca)
js/main.js        Interacciones: mapas, demo SOS, flota, pánico, roles, agenda, ROI…
assets/           Logo original y versiones recortadas/transparentes (claro y oscuro)
```

## Ver en local

```bash
python3 -m http.server 8080
```

Abrir http://localhost:8080

## Secciones

1. Hero con consola de despacho animada
2. Reto: operación manual vs. BioSOS
3. Plataforma (5 módulos)
4. Demo interactiva del botón SOS (mantener presionado)
5. Centro de control de flota: mapa en vivo, combustible, mantenimiento, alertas, desvío de ruta
6. Botón de pánico y enlace por cuadrante de Policía (simulación)
7. 7 perfiles de usuario
8. Programador de traslados recurrentes
9. Portafolio de servicios (TAM, TAB, APH, programados, neonatal…)
10. Marco normativo (Res. 3100/2019, NTC 3729, Ley 1581/2012, Res. 2275/2023…) + autodiagnóstico
11. Cobertura de frontera (mapa interactivo)
12. Benchmark internacional
13. Calculadora de ahorro
14. Descarga de la app
15. Planes, preguntas frecuentes y formulario de demo

## Pendiente antes de publicar

- Conectar el formulario de demo a un backend, CRM o correo (hoy solo muestra confirmación).
- Agregar WhatsApp, correo y dirección reales en la sección de contacto.
- Reemplazar el QR decorativo y los enlaces de App Store / Google Play cuando la app exista.
- Política de tratamiento de datos y términos de uso (enlaces del pie de página).
- Las cifras, unidades y nombres de las demos son ilustrativos.
