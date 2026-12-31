import { getImageProps } from "next/image";

// Keep the existing animated img elements. The optimizer fetches the poster on the server.
export function youtubeThumbnail(id: string) {
    return getImageProps({
        src: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        alt: "",
        width: 480,
        height: 360,
    }).props.src;
}
