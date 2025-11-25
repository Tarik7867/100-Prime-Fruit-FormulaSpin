export type SymbolType = 
  | 'cherry'
  | 'lemon'
  | 'grape'
  | 'watermelon'
  | 'orange'
  | 'strawberry'
  | 'plum'
  | 'bell';

export interface Symbol {
  type: SymbolType;
  texture: string;
}

export interface ReelConfig {
  x: number;
  symbolHeight: number;
  symbolWidth: number;
}

export interface SpinConfig {
  minSpinTime: number;
  spinSpeed: number;
  stopDelay: number;
}
