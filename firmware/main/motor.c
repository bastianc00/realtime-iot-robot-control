#include "motor.h"
#include "driver/ledc.h"

/* --- Pines (mismos que Lab 1 Ejercicio 5) --- */
#define MOTOR_ENA    5
#define MOTOR_ENB    6
#define MOTOR_IZQ_A  15
#define MOTOR_IZQ_B  16
#define MOTOR_DER_A  17
#define MOTOR_DER_B  18

/* --- Velocidades (0-255, resolución 8 bits) --- */
#define VEL_NORMAL  200
#define VEL_GIRO    180

/* Orden de canales LEDC: IZQ_A, IZQ_B, DER_A, DER_B, ENA, ENB */
static const int PINES[6] = {
    MOTOR_IZQ_A, MOTOR_IZQ_B, MOTOR_DER_A, MOTOR_DER_B, MOTOR_ENA, MOTOR_ENB
};

static void set_motors(int izq_a, int izq_b, int der_a, int der_b, int vel) {
    ledc_set_duty(LEDC_LOW_SPEED_MODE, LEDC_CHANNEL_0, izq_a ? 255 : 0);
    ledc_update_duty(LEDC_LOW_SPEED_MODE, LEDC_CHANNEL_0);

    ledc_set_duty(LEDC_LOW_SPEED_MODE, LEDC_CHANNEL_1, izq_b ? 255 : 0);
    ledc_update_duty(LEDC_LOW_SPEED_MODE, LEDC_CHANNEL_1);

    ledc_set_duty(LEDC_LOW_SPEED_MODE, LEDC_CHANNEL_2, der_a ? 255 : 0);
    ledc_update_duty(LEDC_LOW_SPEED_MODE, LEDC_CHANNEL_2);

    ledc_set_duty(LEDC_LOW_SPEED_MODE, LEDC_CHANNEL_3, der_b ? 255 : 0);
    ledc_update_duty(LEDC_LOW_SPEED_MODE, LEDC_CHANNEL_3);

    /* ENA y ENB controlan la velocidad real */
    ledc_set_duty(LEDC_LOW_SPEED_MODE, LEDC_CHANNEL_4, vel);
    ledc_update_duty(LEDC_LOW_SPEED_MODE, LEDC_CHANNEL_4);

    ledc_set_duty(LEDC_LOW_SPEED_MODE, LEDC_CHANNEL_5, vel);
    ledc_update_duty(LEDC_LOW_SPEED_MODE, LEDC_CHANNEL_5);
}

void motor_init(void) {
    ledc_timer_config_t timer = {
        .speed_mode      = LEDC_LOW_SPEED_MODE,
        .timer_num       = LEDC_TIMER_0,
        .duty_resolution = LEDC_TIMER_8_BIT,
        .freq_hz         = 1000,
        .clk_cfg         = LEDC_AUTO_CLK
    };
    ledc_timer_config(&timer);

    for (int i = 0; i < 6; i++) {
        ledc_channel_config_t ch = {
            .speed_mode = LEDC_LOW_SPEED_MODE,
            .channel    = (ledc_channel_t)i,
            .timer_sel  = LEDC_TIMER_0,
            .intr_type  = LEDC_INTR_DISABLE,
            .gpio_num   = PINES[i],
            .duty       = 0,
            .hpoint     = 0
        };
        ledc_channel_config(&ch);
    }
}

void motor_forward(void) { set_motors(1, 0, 1, 0, VEL_NORMAL); }
void motor_back(void)    { set_motors(0, 1, 0, 1, VEL_NORMAL); }
void motor_left(void)    { set_motors(1, 0, 0, 0, VEL_GIRO);   } /* solo motor izquierdo */
void motor_right(void)   { set_motors(0, 0, 1, 0, VEL_GIRO);   } /* solo motor derecho */
void motor_stop(void)    { set_motors(0, 0, 0, 0, 0);           }
