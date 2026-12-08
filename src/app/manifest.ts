// // manifest.ts
export default function manifest() {
    return {
        "version": "1.0.0",
        "name": "Accountant Pathfinder",
        "short_name": "Pathfinder",
        "description": "Structured certification pathways, live cohort learning, and real community for serious professionals.",
        "start_url": "/",
        "display": "standalone",
        "background_color": "#faf9f6",
        "theme_color": "#faf9f6",
        "icons": [
            {
                "src": "/icons/icon-192x192.png",
                "sizes": "192x192",
                "type": "image/png"
            },
            {
                "src": "/icons/icon-512x512.png",
                "sizes": "512x512",
                "type": "image/png"
            }
        ]
    };
}