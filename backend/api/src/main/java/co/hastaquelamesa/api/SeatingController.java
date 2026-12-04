package co.hastaquelamesa.api;

import co.hastaquelamesa.motor.aplicacion.Respuesta;
import co.hastaquelamesa.motor.aplicacion.ServicioDistribucion;
import co.hastaquelamesa.motor.busqueda.Opciones;
import co.hastaquelamesa.motor.dominio.Configuracion;
import co.hastaquelamesa.motor.problema.ConstructorProblema;
import co.hastaquelamesa.motor.validacion.ValidadorSolucion;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;

@RestController
@RequestMapping("/api")
public class SeatingController {
    private final ServicioDistribucion servicio;
    private final Trabajos trabajos;

    public SeatingController(ServicioDistribucion servicio, Trabajos trabajos) {
        this.servicio = servicio;
        this.trabajos = trabajos;
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        return Map.of("estado", "ok", "motor", "Java " + Runtime.version().feature() + " · backtracking", "version", "1.0.0");
    }

    /** Universo inicial de la boda (exportado desde los datos del frontend). Útil para probar la API. */
    @GetMapping(value = "/seating/sample", produces = MediaType.APPLICATION_JSON_VALUE)
    public String muestra() throws IOException {
        return new ClassPathResource("boda-inicial.json").getContentAsString(StandardCharsets.UTF_8);
    }

    @PostMapping("/seating/validate")
    public ConstructorProblema.Resultado validar(@RequestBody Configuracion cfg) {
        ConstructorProblema.Resultado r = servicio.validarConfiguracion(requerir(cfg));
        return new ConstructorProblema.Resultado(null, r.hallazgos());
    }

    @PostMapping("/seating/solve")
    public Respuesta resolver(@RequestBody Solicitudes.Resolver s) {
        return ejecutarResolver(s.configuracion(), s.estrategia(), s.limites(), null);
    }

    @PostMapping("/seating/reorganize")
    public Respuesta reorganizar(@RequestBody Solicitudes.Reorganizar s) {
        return ejecutarReorganizar(s.configuracion(), s.distribucionAnterior(), s.limites(), null);
    }

    @PostMapping("/seating/validate-solution")
    public ValidadorSolucion.Informe validarSolucion(@RequestBody Solicitudes.ValidarSolucion s) {
        return servicio.validarSolucion(requerir(s.configuracion()), s.distribucion() == null ? Map.of() : s.distribucion());
    }

    // ---------------- Trabajos asíncronos (permiten cancelar) ----------------

    @PostMapping("/seating/jobs")
    public Trabajos.Estado crearTrabajo(@RequestBody Solicitudes.Trabajo t) {
        requerir(t.configuracion());
        boolean reorganizar = "REORGANIZAR".equalsIgnoreCase(t.tipo());
        return trabajos.iniciar(cancelar -> reorganizar
                ? ejecutarReorganizar(t.configuracion(), t.distribucionAnterior(), t.limites(), cancelar)
                : ejecutarResolver(t.configuracion(), t.estrategia(), t.limites(), cancelar));
    }

    @GetMapping("/seating/jobs/{id}")
    public ResponseEntity<Trabajos.Estado> consultar(@PathVariable String id) {
        Trabajos.Estado e = trabajos.consultar(id);
        return e == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(e);
    }

    @DeleteMapping("/seating/jobs/{id}")
    public ResponseEntity<Trabajos.Estado> cancelar(@PathVariable String id) {
        Trabajos.Estado e = trabajos.cancelar(id);
        return e == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(e);
    }

    private Respuesta ejecutarResolver(Configuracion cfg, Solicitudes.Estrategia est, Solicitudes.Limites lim, AtomicBoolean cancelar) {
        requerir(cfg);
        Opciones op = lim == null ? Opciones.solucionInicial() : lim.aplicar(Opciones.solucionInicial());
        if (est == Solicitudes.Estrategia.BASICO) return servicio.resolverBasico(cfg, op, cancelar);
        return servicio.resolver(cfg, op, cancelar);
    }

    private Respuesta ejecutarReorganizar(Configuracion cfg, Map<Integer, Integer> anterior, Solicitudes.Limites lim, AtomicBoolean cancelar) {
        requerir(cfg);
        Opciones op = lim == null ? Opciones.reorganizacion() : lim.aplicar(Opciones.reorganizacion());
        return servicio.reorganizar(cfg, anterior == null ? Map.of() : anterior, op, cancelar);
    }

    private static Configuracion requerir(Configuracion cfg) {
        if (cfg == null) throw new SolicitudInvalida("Falta la configuración (invitados, mesas y restricciones).");
        return cfg;
    }

    static final class SolicitudInvalida extends RuntimeException {
        SolicitudInvalida(String m) { super(m); }
    }
}
