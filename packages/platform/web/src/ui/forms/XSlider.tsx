import { Slider } from '@chakra-ui/react';

export function XSlider(props: Slider.RootProps) {
  return (
    <Slider.Root {...props}>
      <Slider.Control>
        <Slider.Track>
          <Slider.Range />
        </Slider.Track>
        <Slider.Thumbs />
      </Slider.Control>
    </Slider.Root>
  );
}
