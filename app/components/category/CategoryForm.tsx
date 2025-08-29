import React from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, Save, X, Palette } from 'lucide-react'

import { Button } from '~/components/ui/button'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { useCreateCategory, useUpdateCategory } from '~/hooks/useCategories'
import { categorySchema, CATEGORY_COLORS } from '~/types/category'
import type { Category, CategoryFormData } from '~/types/category'

interface CategoryFormProps {
  category?: Category
  onSuccess: () => void
  onCancel: () => void
}

export function CategoryForm({ category, onSuccess, onCancel }: CategoryFormProps) {
  const createCategory = useCreateCategory()
  const updateCategory = useUpdateCategory()
  const isEditing = !!category
  const isLoading = createCategory.isPending || updateCategory.isPending

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
    reset,
  } = useForm<CategoryFormData>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name || '',
      color: category?.color || CATEGORY_COLORS[0],
    },
  })

  const selectedColor = watch('color')

  const onSubmit = async (data: CategoryFormData) => {
    try {
      if (isEditing && category) {
        await updateCategory.mutateAsync({
          id: category.id,
          updates: data,
        })
      } else {
        await createCategory.mutateAsync(data)
      }
      reset()
      onSuccess()
    } catch (error) {
      console.error('Error saving category:', error)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Category Name *</Label>
        <Input
          id="name"
          placeholder="Enter category name..."
          {...register('name')}
          disabled={isLoading}
        />
        {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
      </div>

      <div className="space-y-2">
        <Label>Category Color</Label>
        <Controller
          name="color"
          control={control}
          render={({ field }) => (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div
                  className="w-6 h-6 rounded-full border-2 border-border"
                  style={{ backgroundColor: selectedColor }}
                />
                <span className="text-sm font-medium">{selectedColor}</span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {CATEGORY_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`w-8 h-8 rounded-full border-2 transition-all hover:scale-110 ${
                      field.value === color
                        ? 'border-foreground ring-2 ring-offset-2 ring-foreground'
                        : 'border-border hover:border-foreground'
                    }`}
                    style={{ backgroundColor: color }}
                    onClick={() => field.onChange(color)}
                    disabled={isLoading}
                    title={color}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="custom-color" className="text-xs">
                  Custom:
                </Label>
                <Input
                  id="custom-color"
                  type="color"
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value)}
                  className="w-16 h-8 p-1 border rounded cursor-pointer"
                  disabled={isLoading}
                />
              </div>
            </div>
          )}
        />
        {errors.color && <p className="text-sm text-destructive">{errors.color.message}</p>}
      </div>

      <div className="flex justify-end space-x-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
          <X className="h-4 w-4 mr-2" />
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Save className="h-4 w-4 mr-2" />
          )}
          {isEditing ? 'Update Category' : 'Create Category'}
        </Button>
      </div>
    </form>
  )
}