package co.hastaquelamesa.api;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.servlet.resource.NoResourceFoundException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

/** Errores comprensibles en español. Nunca se devuelve una solución ficticia. */
@RestControllerAdvice
public class ManejadorErrores {

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<Map<String, String>> json(HttpMessageNotReadableException e) {
        return ResponseEntity.badRequest().body(Map.of("estado", "ENTRADA_INVALIDA",
                "mensaje", "El cuerpo de la solicitud no es un JSON válido para este contrato."));
    }

    @ExceptionHandler(SeatingController.SolicitudInvalida.class)
    ResponseEntity<Map<String, String>> invalida(SeatingController.SolicitudInvalida e) {
        return ResponseEntity.badRequest().body(Map.of("estado", "ENTRADA_INVALIDA", "mensaje", e.getMessage()));
    }

    /** Ruta inexistente: antes caía en el manejador general y respondía 500. */
    @ExceptionHandler(NoResourceFoundException.class)
    ResponseEntity<Map<String, String>> noEncontrado(NoResourceFoundException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("estado", "NO_ENCONTRADO",
                "mensaje", "No existe el recurso /" + e.getResourcePath().replaceFirst("^/", "") + "."));
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    ResponseEntity<Map<String, String>> metodo(HttpRequestMethodNotSupportedException e) {
        return ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED).body(Map.of("estado", "ENTRADA_INVALIDA",
                "mensaje", "El método " + e.getMethod() + " no está admitido en esta ruta."));
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<Map<String, String>> otro(Exception e) {
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("estado", "ERROR_INTERNO",
                "mensaje", "Error inesperado del servidor: " + e.getClass().getSimpleName()));
    }
}
