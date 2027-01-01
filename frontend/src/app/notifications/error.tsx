"use client"

export default function NotificationsErrorPage({error, reset}: 
    {
        error: Error & { digest?: string };
        reset: () => void;
    }) {
    
        return (
            <div
                style={{
                    minHeight: "60dvh",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "0.75rem",
                    padding: "2rem 1.5rem",
                    textAlign: "center",
                    backgroundColor: "Canvas",
                    color: "CanvasText",
                }}
            >
                <h2
                    style={{
                        margin: 0,
                        fontSize: "1.5rem",
                        fontWeight: 600,
                        color: "CanvasText",
                    }}
                >
                    Something went wrong!
                </h2>
                <p
                    style={{
                        margin: 0,
                        maxWidth: "420px",
                        fontSize: "0.95rem",
                        lineHeight: 1.5,
                        color: "CanvasText",
                    }}
                >
                    {error.message}
                </p>
                <button
                    type="button"
                    onClick={() => reset()}
                    style={{
                        marginTop: "0.5rem",
                        padding: "0.625rem 1.25rem",
                        fontSize: "0.95rem",
                        fontWeight: 500,
                        color: "CanvasText",
                        backgroundColor: "#4f46e5",
                        border: "none",
                        borderRadius: "0.5rem",
                        cursor: "pointer",
                    }}
                >
                    Try again
                </button>
        </div>
    );
}