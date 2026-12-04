package co.hastaquelamesa.api;

import co.hastaquelamesa.motor.aplicacion.Respuesta;
import jakarta.annotation.PreDestroy;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Function;

/**
 * Trabajos de búsqueda en segundo plano, en memoria. Permiten consultar el
 * progreso (terminado o no) y cancelar. Se pierden al reiniciar el servidor.
 */
@Component
public class Trabajos {
    public record Estado(String id, boolean terminado, boolean cancelacionSolicitada, Respuesta respuesta, String error) {}

    private record Registro(AtomicBoolean cancelar, Future<Respuesta> futuro, long creado) {}

    private final ExecutorService ejecutor = Executors.newFixedThreadPool(2);
    private final Map<String, Registro> registros = new ConcurrentHashMap<>();

    public Estado iniciar(Function<AtomicBoolean, Respuesta> tarea) {
        limpiar();
        String id = UUID.randomUUID().toString();
        AtomicBoolean cancelar = new AtomicBoolean(false);
        registros.put(id, new Registro(cancelar, ejecutor.submit(() -> tarea.apply(cancelar)), System.currentTimeMillis()));
        return consultar(id);
    }

    public Estado consultar(String id) {
        Registro r = registros.get(id);
        if (r == null) return null;
        if (!r.futuro().isDone()) return new Estado(id, false, r.cancelar().get(), null, null);
        try {
            return new Estado(id, true, r.cancelar().get(), r.futuro().get(), null);
        } catch (ExecutionException | InterruptedException e) {
            return new Estado(id, true, r.cancelar().get(), null, "Error interno del motor: " + e.getMessage());
        }
    }

    public Estado cancelar(String id) {
        Registro r = registros.get(id);
        if (r == null) return null;
        r.cancelar().set(true);
        return consultar(id);
    }

    /** Descarta trabajos terminados con más de 10 minutos. */
    private void limpiar() {
        long limite = System.currentTimeMillis() - 600_000;
        registros.entrySet().removeIf(e -> e.getValue().futuro().isDone() && e.getValue().creado() < limite);
    }

    @PreDestroy
    void cerrar() {
        ejecutor.shutdownNow();
    }
}
