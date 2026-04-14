idf_component_register(
    SRCS
        "main.c"
        "motor.c"
        "ws_client.c"
    INCLUDE_DIRS "."
    REQUIRES
        esp_wifi
        nvs_flash
        esp_event
        esp_netif
        driver
        esp_driver_ledc
        esp_websocket_client
        log
        cjson
)