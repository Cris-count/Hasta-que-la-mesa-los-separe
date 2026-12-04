package co.hastaquelamesa.motor;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.HexFormat;

import static org.junit.jupiter.api.Assertions.*;

/**
 * El laboratorio de Angular muestra el código Java REAL copiado por
 * tools/sincronizar-fuente-java.mjs. Si un archivo del motor cambia y no se
 * regenera la copia, los números de línea que ve el estudiante serían falsos:
 * esta prueba lo impide.
 */
@DisplayName("La copia del código Java en el frontend está sincronizada")
class FuenteSincronizadaTest {

    private static final Path FUENTES = Path.of("src/main/java/co/hastaquelamesa/motor/busqueda");
    private static final Path GENERADO = Path.of("../../src/app/features/lab/model/java-fuente.generated.ts");

    @Test
    void shaCoincide() throws Exception {
        assertTrue(Files.exists(GENERADO), "Falta " + GENERADO + ": ejecutar node tools/sincronizar-fuente-java.mjs");
        String ts = Files.readString(GENERADO);
        for (String archivo : new String[]{"BacktrackingBasico.java", "MotorBacktracking.java", "Restricciones.java"}) {
            byte[] bytes = Files.readAllBytes(FUENTES.resolve(archivo));
            String sha = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
            assertTrue(ts.contains(archivo + " " + sha),
                    archivo + " cambió: ejecutar node tools/sincronizar-fuente-java.mjs para actualizar el laboratorio");
        }
    }
}
