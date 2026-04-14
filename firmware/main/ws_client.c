#include "ws_client.h"
#include "motor.h"

#include "esp_websocket_client.h"
#include "esp_log.h"
#include "cJSON.h"
#include <string.h>

static const char *TAG = "WS_CLIENT";

static esp_websocket_client_handle_t s_client = NULL;

/* Ultimo comando ejecutado — solo logear cuando cambia */
static char s_last_cmd[16] = "";

static void log_if_changed(const char *cmd) {
    if (strcmp(s_last_cmd, cmd) != 0) {
        ESP_LOGI(TAG, "CMD: %s", cmd);
        strncpy(s_last_cmd, cmd, sizeof(s_last_cmd) - 1);
    }
}

/* --- Despacho de comandos recibidos --- */
static void dispatch_command(const char *data, int len) {
    cJSON *root = cJSON_ParseWithLength(data, len);
    if (!root) {
        ESP_LOGW(TAG, "JSON invalido: %.*s", len, data);
        return;
    }

    cJSON *type = cJSON_GetObjectItemCaseSensitive(root, "type");
    if (!cJSON_IsString(type)) goto cleanup;

    if (strcmp(type->valuestring, "stop") == 0) {
        motor_stop();
        log_if_changed("stop");

    } else if (strcmp(type->valuestring, "move") == 0) {
        cJSON *dir = cJSON_GetObjectItemCaseSensitive(root, "dir");
        if (!cJSON_IsString(dir)) goto cleanup;

        if      (strcmp(dir->valuestring, "forward") == 0) { motor_forward(); log_if_changed("forward"); }
        else if (strcmp(dir->valuestring, "back")    == 0) { motor_back();    log_if_changed("back");    }
        else if (strcmp(dir->valuestring, "left")    == 0) { motor_left();    log_if_changed("left");    }
        else if (strcmp(dir->valuestring, "right")   == 0) { motor_right();   log_if_changed("right");   }
        else { ESP_LOGW(TAG, "Direccion desconocida: %s", dir->valuestring); }

        /* ACK al servidor */
        const char *ack = "{\"type\":\"ack\",\"status\":\"ok\"}";
        esp_websocket_client_send_text(s_client, ack, strlen(ack), pdMS_TO_TICKS(1000));
    }

cleanup:
    cJSON_Delete(root);
}

/* --- Handler de eventos WebSocket --- */
static void ws_event_handler(void *handler_args, esp_event_base_t base,
                              int32_t event_id, void *event_data) {
    esp_websocket_event_data_t *data = (esp_websocket_event_data_t *)event_data;

    switch (event_id) {
        case WEBSOCKET_EVENT_CONNECTED: {
            ESP_LOGI(TAG, "Conectado al servidor relay");
            const char *hello = "{\"type\":\"connected\",\"role\":\"esp32\"}";
            esp_websocket_client_send_text(s_client, hello, strlen(hello), pdMS_TO_TICKS(1000));
            break;
        }

        case WEBSOCKET_EVENT_DATA:
            if (data->op_code == 1 && data->data_len > 0) { /* opcode 1 = text frame */
                dispatch_command(data->data_ptr, data->data_len);
            }
            break;

        case WEBSOCKET_EVENT_DISCONNECTED:
            ESP_LOGW(TAG, "Desconectado del servidor. Reconectando...");
            motor_stop();
            break;

        case WEBSOCKET_EVENT_ERROR:
            ESP_LOGE(TAG, "Error en WebSocket");
            motor_stop();
            break;

        default:
            break;
    }
}

/* --- API publica --- */
void ws_client_start(const char *uri) {
    esp_websocket_client_config_t cfg = {
        .uri                  = uri,
        .reconnect_timeout_ms = 5000,
        .network_timeout_ms   = 10000,
        /* Para WSS (produccion): agregar .cert_pem con el root CA de Let's Encrypt */
        /* .cert_pem = (const char *)server_root_cert_pem_start, */
    };

    s_client = esp_websocket_client_init(&cfg);
    esp_websocket_register_events(s_client, WEBSOCKET_EVENT_ANY, ws_event_handler, NULL);
    esp_websocket_client_start(s_client);

    ESP_LOGI(TAG, "WS client iniciado → %s", uri);
}
