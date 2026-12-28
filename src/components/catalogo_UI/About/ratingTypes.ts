export interface RatingInterface {
  description: string;
  selectedRating: number;
}

export const initialState: RatingInterface = {
  description: "",
  selectedRating: 0,
};
