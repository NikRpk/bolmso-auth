import React from "react";
import { type BolmsoProfileUpdate, type BolmsoUserProfile } from "./profile.js";
import { type BolmsoThemeOptions } from "./urls.js";
export * from "./cookies.js";
export * from "./urls.js";
export * from "./profile.js";
export declare function createBolmsoBrowserClient<Database = any>(): import("@supabase/supabase-js").SupabaseClient<Database, "public" extends Exclude<keyof Database, "__InternalSupabase"> ? Exclude<keyof Database, "__InternalSupabase"> & "public" : string & Exclude<keyof Database, "__InternalSupabase">, ("public" extends Exclude<keyof Database, "__InternalSupabase"> ? Exclude<keyof Database, "__InternalSupabase"> & "public" : string & Exclude<keyof Database, "__InternalSupabase">) extends infer T ? T extends ("public" extends Exclude<keyof Database, "__InternalSupabase"> ? Exclude<keyof Database, "__InternalSupabase"> & "public" : string & Exclude<keyof Database, "__InternalSupabase">) ? T extends string & Exclude<keyof Database, "__InternalSupabase"> ? T : "public" extends Exclude<keyof Database, "__InternalSupabase"> ? Exclude<keyof Database, "__InternalSupabase"> & "public" : string & Exclude<Exclude<keyof Database, "__InternalSupabase">, "__InternalSupabase"> : never : never, Omit<Database, "__InternalSupabase">[("public" extends Exclude<keyof Database, "__InternalSupabase"> ? Exclude<keyof Database, "__InternalSupabase"> & "public" : string & Exclude<keyof Database, "__InternalSupabase">) extends infer T_1 ? T_1 extends ("public" extends Exclude<keyof Database, "__InternalSupabase"> ? Exclude<keyof Database, "__InternalSupabase"> & "public" : string & Exclude<keyof Database, "__InternalSupabase">) ? T_1 extends string & Exclude<keyof Database, "__InternalSupabase"> ? T_1 : "public" extends Exclude<keyof Database, "__InternalSupabase"> ? Exclude<keyof Database, "__InternalSupabase"> & "public" : string & Exclude<Exclude<keyof Database, "__InternalSupabase">, "__InternalSupabase"> : never : never] extends {
    Tables: Record<string, {
        Row: Record<string, unknown>;
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
        Relationships: {
            foreignKeyName: string;
            columns: string[];
            isOneToOne?: boolean;
            referencedRelation: string;
            referencedColumns: string[];
        }[];
        ComputedFields?: string;
    }>;
    Views: Record<string, {
        Row: Record<string, unknown>;
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
        Relationships: {
            foreignKeyName: string;
            columns: string[];
            isOneToOne?: boolean;
            referencedRelation: string;
            referencedColumns: string[];
        }[];
        ComputedFields?: string;
    } | {
        Row: Record<string, unknown>;
        Relationships: {
            foreignKeyName: string;
            columns: string[];
            isOneToOne?: boolean;
            referencedRelation: string;
            referencedColumns: string[];
        }[];
        ComputedFields?: string;
    }>;
    Functions: Record<string, {
        Args: Record<string, unknown> | never;
        Returns: unknown;
        SetofOptions?: {
            isSetofReturn?: boolean | undefined;
            isOneToOne?: boolean | undefined;
            isNotNullable?: boolean | undefined;
            to: string;
            from: string;
        };
    }>;
} ? Omit<Database, "__InternalSupabase">[("public" extends Exclude<keyof Database, "__InternalSupabase"> ? Exclude<keyof Database, "__InternalSupabase"> & "public" : string & Exclude<keyof Database, "__InternalSupabase">) extends infer T_2 ? T_2 extends ("public" extends Exclude<keyof Database, "__InternalSupabase"> ? Exclude<keyof Database, "__InternalSupabase"> & "public" : string & Exclude<keyof Database, "__InternalSupabase">) ? T_2 extends string & Exclude<keyof Database, "__InternalSupabase"> ? T_2 : "public" extends Exclude<keyof Database, "__InternalSupabase"> ? Exclude<keyof Database, "__InternalSupabase"> & "public" : string & Exclude<Exclude<keyof Database, "__InternalSupabase">, "__InternalSupabase"> : never : never] : never, ("public" extends Exclude<keyof Database, "__InternalSupabase"> ? Exclude<keyof Database, "__InternalSupabase"> & "public" : string & Exclude<keyof Database, "__InternalSupabase">) extends infer T_3 ? T_3 extends ("public" extends Exclude<keyof Database, "__InternalSupabase"> ? Exclude<keyof Database, "__InternalSupabase"> & "public" : string & Exclude<keyof Database, "__InternalSupabase">) ? T_3 extends string & Exclude<keyof Database, "__InternalSupabase"> ? Database extends {
    __InternalSupabase: {
        PostgrestVersion: string;
    };
} ? Database["__InternalSupabase"] : {
    PostgrestVersion: "12";
} : T_3 extends {
    PostgrestVersion: string;
} ? T_3 : never : never : never>;
export declare function getBolmsoSupabaseClient(): any;
export declare function useBolmsoAuth(): {
    user: BolmsoUserProfile | null;
    loading: boolean;
    signOut: () => Promise<void>;
    updateProfile: (updates: BolmsoProfileUpdate) => Promise<{
        error: string | null;
    }>;
};
export interface BolmsoAuthButtonProps extends BolmsoThemeOptions {
    nextUrl?: string;
    hubOrigin?: string;
    showSignUp?: boolean;
    showAccountLink?: boolean;
    className?: string;
}
export declare function BolmsoAuthButton({ nextUrl, hubOrigin, showSignUp, showAccountLink, className, ...themeOptions }: BolmsoAuthButtonProps): React.JSX.Element;
export interface BolmsoLoginRedirectProps extends BolmsoThemeOptions {
    defaultNext?: string;
    defaultMode?: "signin" | "signup" | "forgot";
    hubOrigin?: string;
    checkExistingSession?: boolean;
    onExistingSession?: (nextTarget: string) => void;
    renderRedirecting?: () => React.ReactNode;
    renderNotAdmin?: (props: {
        switchHref: string;
    }) => React.ReactNode;
}
export declare function BolmsoLoginRedirect({ defaultNext, defaultMode, hubOrigin, checkExistingSession, onExistingSession, renderRedirecting, renderNotAdmin, ...themeOptions }: BolmsoLoginRedirectProps): React.JSX.Element;
//# sourceMappingURL=client.d.ts.map