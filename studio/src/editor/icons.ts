import {
  AlignLeft, AppWindow, Columns3, GalleryHorizontalEnd, Image, LayoutPanelTop,
  List, MapPinned, PanelBottom, PanelsTopLeft, ShoppingBag, SquareMenu, TextCursorInput,
} from 'lucide-react'
import type { BlockType } from '../model'

export const blockIcons = {
  Header: PanelBottom,
  Hero: LayoutPanelTop,
  Navigation: List,
  ProductCard: AppWindow,
  Catalog: Columns3,
  Cart: ShoppingBag,
  Form: TextCursorInput,
  Text: AlignLeft,
  Image,
  Gallery: GalleryHorizontalEnd,
  Footer: SquareMenu,
  CityApp: MapPinned,
} satisfies Record<BlockType, typeof PanelsTopLeft>
