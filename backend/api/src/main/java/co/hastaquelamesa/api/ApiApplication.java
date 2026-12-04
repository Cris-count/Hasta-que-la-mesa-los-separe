package co.hastaquelamesa.api;

import co.hastaquelamesa.motor.aplicacion.ServicioDistribucion;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * API REST del motor. Flujo: Angular → API REST → ServicioDistribucion → motor Java puro.
 * Sin base de datos: cada solicitud trae la configuración completa; los trabajos
 * asíncronos se guardan en memoria y se pierden al reiniciar.
 */
@SpringBootApplication
public class ApiApplication {

    public static void main(String[] args) {
        SpringApplication.run(ApiApplication.class, args);
    }

    @Bean
    ServicioDistribucion servicioDistribucion() {
        return new ServicioDistribucion();
    }

    @Bean
    WebMvcConfigurer cors() {
        return new WebMvcConfigurer() {
            @Override
            public void addCorsMappings(CorsRegistry r) {
                r.addMapping("/api/**").allowedOrigins("http://localhost:4200", "http://127.0.0.1:4200")
                        .allowedMethods("GET", "POST", "DELETE");
            }
        };
    }
}
