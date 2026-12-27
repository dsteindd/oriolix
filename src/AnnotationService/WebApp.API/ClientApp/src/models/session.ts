export type SessionUser = {
    id: string;
    name: string;
    isAdmin: boolean;
};

export type User = {
    id: string;
    mail: string;
    fullName: string;
    roles: string[];
};
