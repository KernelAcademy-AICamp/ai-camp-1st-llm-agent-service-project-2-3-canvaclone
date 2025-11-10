declare module "tui-image-editor" {
  export default class ImageEditor {
    constructor(element: HTMLElement | string, options?: any);
    destroy(): void;
    loadImageFromURL(url: string, imageName: string): Promise<any>;
    addImageObject(imgUrl: string): void;
    undo(): void;
    redo(): void;
    clearObjects(): void;
    toDataURL(): string;
    // Add more methods as needed
  }
}

declare module "tui-image-editor/dist/tui-image-editor.css";
