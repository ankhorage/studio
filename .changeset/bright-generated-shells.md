---
'@ankhorage/studio': patch
---

Stop generated clients from using the app sign-in session as a credential for external API operations. Generated clients now delegate operation identity and validated input to the same-origin trusted host broker, and fail closed until its authenticated server composition is available.
