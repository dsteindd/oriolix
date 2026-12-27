export type HealthStatus = 'Healthy' | 'Degraded' | 'Unhealthy';

export type SystemStatus = {
    status: HealthStatus;
    checkedOn: string;
    services: {name: string; status: HealthStatus; description?: string}[];
};
