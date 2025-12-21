import { useState, useEffect, useRef } from "react";
import apiClient from "@/lib/api/client";

interface SecureImageProps {
    src: string;
    alt: string;
    className?: string;
    style?: React.CSSProperties;
}

export const SecureImage = ({ src, alt, className, style }: SecureImageProps) => {
    const [objectUrl, setObjectUrl] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    // Ref to hold the current object URL for cleanup
    const objectUrlRef = useRef<string | null>(null);

    useEffect(() => {
        let active = true;

        const fetchImage = async () => {
            // If src is already a data URL or blob URL, use it directly
            if (src.startsWith('data:') || src.startsWith('blob:') || src.startsWith('http')) {
                setObjectUrl(src);
                objectUrlRef.current = src;
                setLoading(false);
                return;
            }

            // 1. If it's a URL (relative or absolute) pointing to our uploads API, fetch it with auth headers
            // We check for '/api/' or '/uploads/' which is our new short path
            if (src.startsWith('/uploads/')) {
                try {
                    setLoading(true);
                    const response = await apiClient.get(src, {
                        responseType: 'blob',
                    });

                    if (active) {
                        const url = URL.createObjectURL(response.data);
                        setObjectUrl(url);
                        objectUrlRef.current = url;
                        setLoading(false);
                    }
                } catch (err) {
                    console.error("Error fetching secure image:", err);
                    if (active) {
                        setError(true);
                        setLoading(false);
                    }
                }
            } else {
                // Fallback for static assets or external non-API images
                setObjectUrl(src);
                objectUrlRef.current = src;
                setLoading(false);
            }
        };

        fetchImage();

        return () => {
            active = false;
            const currentUrl = objectUrlRef.current;
            if (currentUrl && currentUrl.startsWith('blob:')) {
                URL.revokeObjectURL(currentUrl);
                objectUrlRef.current = null;
            }
        };
    }, [src]);

    if (loading) {
        return (
            <div className={`${className} bg-gray-200 animate-pulse flex items-center justify-center`}>
                <span className="sr-only">Loading image...</span>
                <i className="pi pi-image text-gray-400" />
            </div>
        );
    }

    if (error || !objectUrl) {
        return (
            <div className={`${className} bg-gray-100 flex items-center justify-center`}>
                <i className="pi pi-exclamation-circle text-red-400" />
            </div>
        );
    }

    return (
        <img
            src={objectUrl}
            alt={alt}
            className={className}
            style={style}
        />
    );
};
