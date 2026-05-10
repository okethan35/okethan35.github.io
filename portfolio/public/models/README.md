# 3D Models Directory

Place your `.glb` model files here.

## File Structure

```
public/
  models/
    project-1.glb
    project-2.glb
    skill-1.glb
    ...
```

## Usage

In your product data (in `GroceryStore3D.jsx`), add the `modelPath` property:

```jsx
{
  id: 'project-1',
  title: 'FEATURED PROJECT',
  // ... other fields
  modelPath: '/models/project-1.glb', // Add this line
}
```

## Model Requirements

- **Format:** GLB (binary GLTF)
- **Recommended size:** < 500KB per model
- **Polygon count:** < 1000 triangles
- **Dimensions:** Match cereal box proportions (roughly 1:1.3:0.2)

## Creating Models

See `3D_MODELS_IMPLEMENTATION_GUIDE.md` for detailed instructions on creating models with:
- Blender (recommended)
- Spline
- Tinkercad
- Or other tools

## Testing

1. Create a simple box model
2. Export as `.glb`
3. Place in this directory
4. Add `modelPath` to product data
5. Click the product to see it in 3D!

## Performance Optimization Pipeline (Desktop-First)

To keep current behavior and visuals stable while improving load/render performance:

1. Inspect the source model:
   - `npx @gltf-transform/cli inspect input.glb`
2. Run baseline optimization:
   - `npm run model:optimize -- public/models/input.glb public/models/output.glb`
3. Validate visual parity in-app:
   - same orientation
   - same scale
   - same camera-facing behavior
4. Replace one model at a time and retest interactions before wider rollout.
5. Complete `public/models/VISUAL_PARITY_CHECKLIST.md` before merging model swaps.

### Recommended Blender Checklist (Before Export)

- Apply transforms and verify pivot/origin placement.
- Remove hidden/internal faces.
- Reuse shared materials where possible.
- Keep texture sizes reasonable and power-of-two where practical.


