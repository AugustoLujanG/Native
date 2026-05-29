# Configurar Gmail para envío de emails (SMTP)

Para que las notificaciones (recordatorios de meetings, etc.) se envíen con **Gmail**, configurá estas variables de entorno.

## Variables de entorno

| Variable      | Valor para Gmail        | Dónde sacarlo |
|---------------|-------------------------|----------------|
| `SMTP_HOST`   | `smtp.gmail.com`        | Fijo para Gmail. |
| `SMTP_PORT`   | `587`                   | 587 = TLS (recomendado). 465 = SSL. |
| `SMTP_SECURE` | `false`                 | `true` solo si usás puerto 465. |
| `SMTP_USER`   | Tu email de Gmail       | Ej: `tu-app@gmail.com`. |
| `SMTP_PASS`   | Contraseña de aplicación| **No** uses la contraseña normal. Ver abajo. |
| `SMTP_FROM`   | (opcional)              | Ej: `"Tu App <tu-app@gmail.com>"`. Si no se setea, se usa `SMTP_USER`. |
| `EMAIL_LOGO_URL` | (opcional)           | URL pública del logo para el mail (ej. `https://tudominio.com/logo-nav.png`). Si no se setea, el backend intenta usar el logo en `notifications/assets/logo-nav.png` incrustado en el mail. |

## Contraseña de aplicación (SMTP_PASS)

Gmail no permite usar la contraseña de la cuenta con aplicaciones externas. Tenés que usar una **contraseña de aplicación**:

1. Entrá a [Google Account → Seguridad](https://myaccount.google.com/security).
2. Activá **Verificación en 2 pasos** si no la tenés.
3. En “Contraseñas de aplicaciones” (o “App passwords”):
   - Si no ves la opción, buscá “Verificación en 2 pasos” y entrá; ahí suele estar el link.
   - Elegí “Correo” y “Otro (nombre personalizado)” → por ejemplo “Profile Service”.
   - Google te muestra una contraseña de 16 caracteres. **Esa** es la que usás en `SMTP_PASS`.

## Ejemplo en `.env`

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=tu-app@gmail.com
SMTP_PASS=abcd efgh ijkl mnop
SMTP_FROM=Tu App <tu-app@gmail.com>
```

Con esto, `KeycloakEmailStrategy` usará Nodemailer para enviar los emails con el asunto y cuerpo (template) a cada destinatario.
