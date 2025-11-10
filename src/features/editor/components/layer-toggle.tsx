"use client";

import { Eye, EyeOff, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu";

interface LayerToggleProps {
  showUniver: boolean;
  showCanvas: boolean;
  onToggleUniver: (show: boolean) => void;
  onToggleCanvas: (show: boolean) => void;
}

export const LayerToggle = ({
  showUniver,
  showCanvas,
  onToggleUniver,
  onToggleCanvas,
}: LayerToggleProps) => {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <Layers className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <div className="px-2 py-1.5 text-sm font-semibold">Layer Visibility</div>
        <DropdownMenuSeparator />

        <DropdownMenuCheckboxItem
          checked={showUniver}
          onCheckedChange={onToggleUniver}
        >
          <div className="flex items-center gap-2">
            {showUniver ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            <span>Excel (Univer)</span>
          </div>
        </DropdownMenuCheckboxItem>

        <DropdownMenuCheckboxItem
          checked={showCanvas}
          onCheckedChange={onToggleCanvas}
        >
          <div className="flex items-center gap-2">
            {showCanvas ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            <span>Canvas (Fabric.js)</span>
          </div>
        </DropdownMenuCheckboxItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={() => {
            onToggleUniver(true);
            onToggleCanvas(true);
          }}
        >
          Show Both Layers
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() => {
            onToggleUniver(true);
            onToggleCanvas(false);
          }}
        >
          Excel Only
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() => {
            onToggleUniver(false);
            onToggleCanvas(true);
          }}
        >
          Canvas Only
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};