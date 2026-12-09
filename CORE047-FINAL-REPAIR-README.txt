ONLY GENIUS CORE-047 FINAL REPAIR
Aplica estos archivos sobre la raíz de ~/only-genius.

Incluye:
- Dashboard AI con conversations.user_id y status active.
- Página de conversación que separa error de consulta de un 404 real.
- API de chat usando exclusivamente public.messages con user_id, role, content, provider, model, metadata.
- Historial limitado a los últimos 20 mensajes y reordenado cronológicamente.
- Perfil y preferencias guardados en profiles; los objetivos se guardan como arreglo JSON en profiles.preferences.learningGoals.
- Middleware SSR para refrescar cookies de Supabase.
- Sin service_role en el flujo normal de chat.

No incluye .env.local, secretos, node_modules, ni cambios de base de datos.
No despliega a producción.
IMPORTANTE: el rate limit implementado es por conteo de mensajes de usuario en la ventana de 60 segundos y está sujeto a concurrencia; no sustituye un limitador distribuido/atómico para producción.
