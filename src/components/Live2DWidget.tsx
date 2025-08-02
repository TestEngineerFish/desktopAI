import React from 'react';
// @ts-ignore
import Live2D from 'react-live2d';

const Live2DWidget: React.FC = () => {
  return (
    <Live2D
      modelPath="/Resources/Hiyori/Hiyori.model3.json"
      width={250}
      height={400}
      right="20px"
      bottom="20px"
    />
  );
};

export default Live2DWidget;