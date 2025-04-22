import { useMutation, useQueryClient } from "@tanstack/react-query"
import { type SubmitHandler, useForm } from "react-hook-form"

import { type TagCreate, TagsService } from "@/client"
import type { ApiError } from "@/client/core/ApiError"
import useCustomToast from "@/hooks/useCustomToast"
import { handleError } from "@/utils"
import {
    Button,
    DialogActionTrigger,
    DialogTitle,
    Input,
    Text,
    VStack,
} from "@chakra-ui/react"
import { useState } from "react"
import { FaPlus } from "react-icons/fa"
import {
    DialogBody,
    DialogCloseTrigger,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogRoot,
    DialogTrigger,
} from "../ui/dialog"
import { Field } from "../ui/field"

const AddTag = () => {
    const [isOpen, setIsOpen] = useState(false)
    const queryClient = useQueryClient()
    const { showSuccessToast } = useCustomToast()

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isValid, isSubmitting },
    } = useForm<TagCreate>({
        mode: "onBlur",
        criteriaMode: "all",
        defaultValues: {
            name: "",
        },
    })

    const mutation = useMutation({
        mutationFn: (data: TagCreate) =>
            TagsService.createTag({ requestBody: data }),
        onSuccess: () => {
            showSuccessToast("Tag created successfully.")
            reset()
            setIsOpen(false)
        },
        onError: (err: ApiError) => {
            handleError(err)
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ["tags"] })
        },
    })

    const onSubmit: SubmitHandler<TagCreate> = (data) => {
        mutation.mutate(data)
    }

    return (
        <DialogRoot
            size={{ base: "xs", md: "md" }}
            placement="center"
            open={isOpen}
            onOpenChange={({ open }) => setIsOpen(open)}
        >
            <DialogTrigger asChild>
                <Button value="add-tag" my={4}>
                    <FaPlus fontSize="16px" />
                    Add Tag
                </Button>
            </DialogTrigger>

            <DialogContent>
                <form onSubmit={handleSubmit(onSubmit)}>
                    <DialogHeader>
                        <DialogTitle>Add Tag</DialogTitle>
                    </DialogHeader>

                    <DialogBody>
                        <Text mb={4}>
                            Enter a name for your new tag.
                        </Text>
                        <VStack gap={4}>
                            <Field
                                required
                                invalid={!!errors.name}
                                errorText={errors.name?.message}
                                label="Tag Name"
                            >
                                <Input
                                    id="name"
                                    placeholder="Name"
                                    type="text"
                                    {...register("name", {
                                        required: "Tag name is required",
                                        minLength: {
                                            value: 1,
                                            message: "Tag name cannot be empty",
                                        },
                                    })}
                                />
                            </Field>
                        </VStack>
                    </DialogBody>

                    <DialogFooter gap={2}>
                        <DialogActionTrigger asChild>
                            <Button
                                variant="subtle"
                                colorScheme="gray"
                                disabled={isSubmitting}
                            >
                                Cancel
                            </Button>
                        </DialogActionTrigger>
                        <Button
                            variant="solid"
                            type="submit"
                            disabled={!isValid}
                            loading={isSubmitting}
                        >
                            Save Tag
                        </Button>
                    </DialogFooter>
                </form>

                <DialogCloseTrigger />
            </DialogContent>
        </DialogRoot>
    )
}

export default AddTag
